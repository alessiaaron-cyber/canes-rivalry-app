begin;
create schema canes_auth;
revoke all on schema canes_auth from public, anon, authenticated;
grant usage on schema canes_auth to supabase_auth_admin;

create function canes_auth.otp_only(event jsonb)
returns jsonb language sql stable security invoker
set search_path = ''
as $$
  select case when event->>'authentication_method' in ('otp', 'token_refresh')
    and event->'claims'->'is_anonymous' = 'false'::jsonb
    and jsonb_typeof(event->'claims'->'email') = 'string'
    and nullif(event->'claims'->>'email', '') is not null
    and coalesce(event->'claims'->>'phone', '') = ''
    and event->'claims'->>'role' = 'authenticated'
    and event->'claims'->>'sub' = event->>'user_id'
    and jsonb_typeof(event#>'{claims,amr}') = 'array'
    and event#>>'{claims,amr,0,method}' = 'otp'
    and jsonb_typeof(event#>'{claims,amr,0,timestamp}') = 'number'
    and event#>'{claims,amr,1}' is null
    then jsonb_build_object('claims',event->'claims')
    else jsonb_build_object('error',jsonb_build_object(
      'http_code',403,'message','Sign in with your email code.'))
    end;
$$;
revoke all on function canes_auth.otp_only(jsonb) from public, anon, authenticated;
grant execute on function canes_auth.otp_only(jsonb) to supabase_auth_admin;
commit;
