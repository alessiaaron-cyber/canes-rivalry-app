-- Disposable database only. Run with psql -v ON_ERROR_STOP=1 -f tests/carryover.sql
begin;
create role anon;
create role authenticated;
create role service_role;
create table public.seasons(id bigint primary key,is_active boolean);
create table public.user_profiles(id uuid primary key,rivalry_slot int,is_active boolean);
create table public.games(
  id bigint primary key,season_id bigint,game_number int,status text default 'Scheduled',
  draft_status text default 'open',current_pick_number int default 1,first_picker_user_id uuid,
  current_pick_user_id uuid,nhl_game_state text default 'FUT',game_start_time timestamptz
);
create table public.picks(game_id bigint references public.games,owner_user_id uuid,pick_slot int,
  player_name text,original_pick_text text,goals int,assists int,points int,is_carry_forward boolean,
  picked_by_user_id uuid,updated_by_user_id uuid,updated_at timestamptz,unique(game_id,owner_user_id,pick_slot));
\ir ../supabase/migrations/20261218145551_carryover_rotation.sql
insert into seasons values (1,true),(2,false);
insert into user_profiles select md5(n::text)::uuid,n,true from generate_series(1,2) n;
insert into games(id,season_id,game_number,first_picker_user_id,current_pick_user_id)
  select n,1,n,md5((2-n%2)::text)::uuid,md5((2-n%2)::text)::uuid from generate_series(1,12) n;
do $$
declare
  a uuid := md5('1')::uuid;
  b uuid := md5('2')::uuid;
  result jsonb;
begin
  assert not has_function_privilege('authenticated','public.apply_rivalry_carryover(bigint)','EXECUTE');
  assert (apply_rivalry_carryover(1)->>'reason')='no-previous-game-with-four-picks';
  update games set status='Final' where id=1;
  insert into picks(game_id,owner_user_id,pick_slot,player_name,goals,points)
    select 1,id,n,concat('Player ',rivalry_slot,n),1,2 from user_profiles cross join generate_series(1,2) n;
  insert into picks(game_id,owner_user_id,pick_slot,player_name) values(2,b,1,'Partial'),(6,b,1,'Drafted');
  update games set first_picker_override=true where id=8;
  update games set status='Hidden' where id=9;
  update games set status='In Progress' where id=11;
  update games set season_id=2 where id=12;
  -- Force a failure after the draft has been replaced.
  alter table games add constraint force_failure check(id<>3 or first_picker_user_id<>md5('2')::uuid) not valid;
  begin
    perform apply_rivalry_carryover(2);
    raise exception 'Expected rollback';
  exception when check_violation then null;
  end;
  assert (select player_name='Partial' from picks where game_id=2);
  assert (select draft_status='open' from games where id=2);
  alter table games drop constraint force_failure;
  result := apply_rivalry_carryover(2);
  assert (result->>'applied')::boolean;
  assert (select count(*)=4 from picks where game_id=2 and is_carry_forward and points=0 and goals=0);
  assert (select count(*)=4 from picks where game_id=1 and points=2);
  assert (select first_picker_user_id=b and current_pick_user_id is null from games where id=2);
  assert (select array_agg(first_picker_user_id order by id) from games)
    = array[a,b,b,a,b,b,a,b,a,a,a,b];
  assert (select bool_and(current_pick_user_id=first_picker_user_id) from games where id>2);
  assert (apply_rivalry_carryover(2)->>'reason')='current-game-has-four-picks';
  update games set status='Final' where id=2;
  assert (apply_rivalry_carryover(2)->>'reason')='inactive-game';
  assert (apply_rivalry_carryover(3)->>'from_game_id')::bigint=2;
  assert (select first_picker_user_id=b from games where id=4);
  assert (select first_picker_user_id=a from games where id=5);
  assert (select player_name='Drafted' from picks where game_id=6);
  assert (apply_rivalry_carryover(12)->>'reason')='inactive-game';
end;
$$;
rollback;
