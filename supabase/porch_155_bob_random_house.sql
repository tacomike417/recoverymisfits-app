-- PORCH STEP 155: High Five Bob gets a random crowd of house accounts every day (25 Dec 2026, Mike)
-- Mike: "make some of your auto accounts. Give them some high fives too. Make the number random."
-- Before this, the same 8 accounts high-fived Bob right after midnight, so the count was always 8.
-- Now, each day:
--   * the number of house high fives is random, somewhere from 10 to 30 (picked from the date)
--   * which house accounts do it is random too, from all the house accounts (house_accounts and
--     the AA crew), skipping retired ones
--   * the first 4 land between 12:00 and 12:30am Eastern so Bob is never at zero in the morning;
--     the rest are spread out between 6am and 9pm, so the count climbs during the day
-- Still one per account per day, same table. The page runs this every time someone opens the Porch
-- (porch_bob_today calls it), so no timer is needed.

create or replace function public.porch_bob_house_tick()
returns int language plpgsql volatile security definer set search_path = public as $$
declare
  today date := (now() at time zone 'America/New_York')::date;
  goal int := 10 + (('x' || substr(md5('bob-goal:' || today::text), 1, 7))::bit(28)::int % 21);  -- 10..30
  added int := 0; n int; r record; at_time timestamptz; i int := 0; mins int;
begin
  for r in
    select m.user_id, m.handle
    from porch_members m
    where m.handle in (select handle from house_accounts union select handle from house_aa_crew)
      and m.handle not in (select handle from porch_house_retired)
    order by md5(m.handle || ':' || today::text)
    limit goal
  loop
    i := i + 1;
    mins := ('x' || substr(md5('bob-at:' || r.handle || ':' || today::text), 1, 7))::bit(28)::int;
    if i <= 4 then
      mins := mins % 31;                 -- 12:00 to 12:30am
    else
      mins := 360 + mins % 901;          -- 6:00am to 9:00pm
    end if;
    at_time := (today::timestamp + make_interval(mins => mins)) at time zone 'America/New_York';
    if now() >= at_time then
      insert into porch_bob_high_fives (user_id, day, created_at) values (r.user_id, today, at_time)
      on conflict do nothing;
      get diagnostics n = row_count; added := added + n;
    end if;
  end loop;
  return added;
end $$;
revoke all on function public.porch_bob_house_tick() from public, anon, authenticated;
grant execute on function public.porch_bob_house_tick() to service_role;

-- catch up today right now
select public.porch_bob_house_tick();

-- what a correct result looks like: goal_today between 10 and 30, high_fives_today 8 or more
select 'porch step 155: ok' as status,
       10 + (('x' || substr(md5('bob-goal:' || ((now() at time zone 'America/New_York')::date)::text), 1, 7))::bit(28)::int % 21) as goal_today,
       (select count(*) from public.porch_bob_high_fives
         where day = (now() at time zone 'America/New_York')::date) as high_fives_today;
