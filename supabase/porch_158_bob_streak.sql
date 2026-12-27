-- porch_158 (27 Dec 2026, Mike): High Five Bob streak. Days in a row you high-fived Bob, counting back
-- from today (or from yesterday if you haven't yet today, so the streak doesn't look broken before you tap).
create or replace function public.porch_bob_streak(who uuid)
 returns integer language sql stable security definer set search_path to 'public'
as $$
  with s as (select case when exists (select 1 from porch_bob_high_fives where user_id = who
                                        and day = (now() at time zone 'America/New_York')::date)
                         then (now() at time zone 'America/New_York')::date
                         else (now() at time zone 'America/New_York')::date - 1 end as s),
  d as (select day, row_number() over (order by day desc) - 1 as k
        from porch_bob_high_fives where user_id = who and day <= (select s from s))
  select count(*)::int from d where day = (select s from s) - k::int
$$;
revoke execute on function public.porch_bob_streak(uuid) from anon, authenticated, public;

create or replace function public.porch_bob_today()
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'America/New_York')::date;
begin
  perform public.porch_bob_house_tick();
  return jsonb_build_object(
    'day',    today,
    'others', (select count(*) from porch_bob_high_fives b where b.day = today
                and b.user_id <> coalesce(me, '00000000-0000-0000-0000-000000000000'::uuid)),
    'mine',   me is not null and exists (select 1 from porch_bob_high_fives b where b.day = today and b.user_id = me),
    'can',    public.porch_bob_can(me),
    'streak', case when me is null then 0 else public.porch_bob_streak(me) end);
end $function$;
