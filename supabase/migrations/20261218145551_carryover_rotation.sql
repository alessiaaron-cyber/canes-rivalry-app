-- No historical backfill. Only a newly applied carryover changes rotation.
alter table public.games add column if not exists first_picker_override boolean not null default false;

create or replace function public.apply_rivalry_carryover(p_game_id bigint)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
  target public.games%rowtype;
  future public.games%rowtype;
  source_id bigint;
  owners uuid[];
  priority uuid;
  filled integer;
  copied integer;
begin
  select * into strict target from public.games where id = p_game_id for update;
  if target.status in ('Final','Hidden') or not exists (
    select 1 from public.seasons where id = target.season_id and is_active
  ) then
    return jsonb_build_object('applied',false,'reason','inactive-game');
  end if;

  -- Recheck under lock in case a draft or another sync finished first.
  perform 1 from public.picks where game_id = target.id for update;
  select count(*) into filled from public.picks
    where game_id = target.id and nullif(btrim(player_name),'') is not null;
  if filled >= 4 then
    return jsonb_build_object('applied',false,'reason','current-game-has-four-picks');
  end if;

  select array_agg(id order by rivalry_slot) into owners from public.user_profiles
    where is_active and rivalry_slot in (1,2);
  if coalesce(cardinality(owners),0) <> 2 or target.first_picker_user_id is null
     or not (target.first_picker_user_id = any(owners)) then
    raise exception 'Missing rivalry picker';
  end if;

  select g.id into source_id
    from public.games g join public.picks p on p.game_id = g.id
    where g.season_id = target.season_id and g.game_number < target.game_number
      and g.status = 'Final' and nullif(btrim(p.player_name),'') is not null
      and p.owner_user_id = any(owners) and p.pick_slot in (1,2)
    group by g.id,g.game_number having count(*) = 4
    order by g.game_number desc limit 1;
  if source_id is null then
    return jsonb_build_object('applied',false,'reason','no-previous-game-with-four-picks');
  end if;

  delete from public.picks where game_id = target.id;
  insert into public.picks (game_id,owner_user_id,pick_slot,player_name,original_pick_text,
    goals,assists,points,is_carry_forward,picked_by_user_id,updated_by_user_id,updated_at)
  select target.id,owner_user_id,pick_slot,btrim(player_name),coalesce(original_pick_text,player_name),
    0,0,0,true,null,null,now()
    from public.picks where game_id = source_id and nullif(btrim(player_name),'') is not null
      and owner_user_id = any(owners) and pick_slot in (1,2);
  get diagnostics copied = row_count;
  if copied <> 4 then raise exception 'Source draft changed during carryover'; end if;
  update public.games set draft_status = 'complete', current_pick_number = 5,
    current_pick_user_id = null where id = target.id;

  priority := target.first_picker_user_id;
  for future in select * from public.games
    where season_id = target.season_id and game_number > target.game_number
      and status <> 'Hidden' order by game_number,id for update
  loop
    -- Protected rows anchor the following sequence. Never rewrite a started draft.
    if future.status = 'Scheduled' and future.draft_status = 'open'
       and future.current_pick_number = 1 and not future.first_picker_override
       and coalesce(future.nhl_game_state,'FUT') in ('FUT','PRE')
       and (future.game_start_time is null or future.game_start_time > now())
       and not exists (select 1 from public.picks where game_id = future.id
                       and nullif(btrim(player_name),'') is not null) then
      update public.games set first_picker_user_id = priority, current_pick_user_id = priority
        where id = future.id and (first_picker_user_id is distinct from priority
                                 or current_pick_user_id is distinct from priority);
    else
      if future.first_picker_user_id = any(owners) then priority := future.first_picker_user_id; end if;
      if exists (select 1 from public.picks where game_id = future.id and is_carry_forward) then
        continue;
      end if;
    end if;
    priority := case when priority = owners[1] then owners[2] else owners[1] end;
  end loop;
  return jsonb_build_object('applied',true,'from_game_id',source_id,'replaced_pick_count',filled);
end;
$$;

revoke all on function public.apply_rivalry_carryover(bigint) from public, anon, authenticated;
grant execute on function public.apply_rivalry_carryover(bigint) to service_role;
