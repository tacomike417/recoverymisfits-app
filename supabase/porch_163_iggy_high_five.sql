-- PORCH STEP 163: HIGH FIVE SISTER IGGY (v4.81, 28 Dec 2026; Mike's design, 27 Dec)
-- Built the same way as High Five Bob (porch_71 / porch_155 / porch_157 / porch_158), but by the WEEK,
-- because her posters are weekly. It means nothing else: no names, no points, no alerts.
--   * one row per person per week (the week starts Monday, New York time)
--   * only a confirmed member's high five counts (the same check Bob uses: porch_bob_can)
--   * the page only ever gets numbers back: others (people besides you this week), mine, can, streak
--     (weeks in a row)
--   * a random 10 to 30 house accounts high-five her every week, so it is never empty: the first 4 on
--     Monday between 4 and 6am, the rest spread over Monday to Friday, 6am to 9pm
-- The page asks porch_iggy_week() whenever one of her posters or her profile is on screen, and that runs
-- the house tick, so no timer is needed.

create table if not exists public.porch_iggy_high_fives (
  user_id    uuid not null references auth.users(id) on delete cascade,
  week       date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, week)
);
alter table public.porch_iggy_high_fives enable row level security;
-- no policies on purpose: only the functions below (security definer) read or write it
revoke all on table public.porch_iggy_high_fives from anon, authenticated;

create or replace function public.porch_iggy_wk()
returns date language sql stable set search_path = public as $$
  select date_trunc('week', (now() at time zone 'America/New_York'))::date
$$;

create or replace function public.porch_iggy_house_tick()
returns int language plpgsql volatile security definer set search_path = public as $$
declare
  wk date := public.porch_iggy_wk();
  goal int := 10 + (('x' || substr(md5('iggy-goal:' || wk::text), 1, 7))::bit(28)::int % 21);   -- 10..30
  added int := 0; n int; r record; at_time timestamptz; i int := 0; x int; mins int;
begin
  for r in
    select m.user_id, m.handle
    from porch_members m
    where m.handle in (select handle from house_accounts union select handle from house_aa_crew)
      and m.handle not in (select handle from porch_house_retired)
      and m.handle <> 'iggy'
    order by md5(m.handle || ':iggy:' || wk::text)
    limit goal
  loop
    i := i + 1;
    x := ('x' || substr(md5('iggy-at:' || r.handle || ':' || wk::text), 1, 7))::bit(28)::int;
    if i <= 4 then
      mins := 240 + x % 121;                              -- Monday 4:00 to 6:00am
    else
      mins := (x % 5) * 1440 + 360 + (x / 7) % 901;       -- Monday..Friday, 6:00am to 9:00pm
    end if;
    at_time := (wk::timestamp + make_interval(mins => mins)) at time zone 'America/New_York';
    if now() >= at_time then
      insert into porch_iggy_high_fives (user_id, week, created_at) values (r.user_id, wk, at_time)
      on conflict do nothing;
      get diagnostics n = row_count; added := added + n;
    end if;
  end loop;
  return added;
end $$;
revoke all on function public.porch_iggy_house_tick() from public, anon, authenticated;
grant execute on function public.porch_iggy_house_tick() to service_role;

-- weeks in a row, counting this week if it's done, otherwise up to last week
create or replace function public.porch_iggy_streak(who uuid)
returns int language sql stable security definer set search_path = public as $$
  with s as (select case when exists (select 1 from porch_iggy_high_fives where user_id = who and week = public.porch_iggy_wk())
                         then public.porch_iggy_wk() else public.porch_iggy_wk() - 7 end as s),
  d as (select week, row_number() over (order by week desc) - 1 as k
        from porch_iggy_high_fives where user_id = who and week <= (select s from s))
  select count(*)::int from d where week = (select s from s) - (k::int * 7)
$$;
revoke all on function public.porch_iggy_streak(uuid) from public, anon, authenticated;
grant execute on function public.porch_iggy_streak(uuid) to service_role;

create or replace function public.porch_iggy_week()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  wk date := public.porch_iggy_wk();
begin
  perform public.porch_iggy_house_tick();
  return jsonb_build_object(
    'week',   wk,
    'others', (select count(*) from porch_iggy_high_fives h where h.week = wk
                and h.user_id <> coalesce(me, '00000000-0000-0000-0000-000000000000'::uuid)),
    'mine',   me is not null and exists (select 1 from porch_iggy_high_fives h where h.week = wk and h.user_id = me),
    'can',    public.porch_bob_can(me),
    'streak', case when me is null then 0 else public.porch_iggy_streak(me) end);
end $$;
revoke all on function public.porch_iggy_week() from public;
grant execute on function public.porch_iggy_week() to anon, authenticated, service_role;

create or replace function public.porch_iggy_high_five()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if public.porch_bob_can(me) then
    insert into porch_iggy_high_fives (user_id, week) values (me, public.porch_iggy_wk()) on conflict do nothing;
  end if;
  return public.porch_iggy_week();
end $$;
revoke all on function public.porch_iggy_high_five() from public, anon;
grant execute on function public.porch_iggy_high_five() to authenticated, service_role;

-- catch up this week right now
select public.porch_iggy_house_tick();

-- what a correct result looks like: this_week is a Monday, house_so_far is 0 or more (it climbs Mon-Fri)
select 'porch step 163: ok' as status, public.porch_iggy_wk() as this_week,
       (select count(*) from public.porch_iggy_high_fives where week = public.porch_iggy_wk()) as house_so_far;
