-- porch_157 (27 Dec 2026, Mike): house accounts give Bob their high fives between 4am and 11am (New York time).
-- Still a random 10–30 a day from all house accounts minus retired ones. No more midnight batch.
create or replace function public.porch_bob_house_tick()
 returns integer language plpgsql security definer set search_path to 'public'
as $function$
declare
  today date := (now() at time zone 'America/New_York')::date;
  goal int := 10 + (('x' || substr(md5('bob-goal:' || today::text), 1, 7))::bit(28)::int % 21);
  added int := 0; n int; r record; at_time timestamptz; mins int;
begin
  for r in
    select m.user_id, m.handle
    from porch_members m
    where m.handle in (select handle from house_accounts union select handle from house_aa_crew)
      and m.handle not in (select handle from porch_house_retired)
    order by md5(m.handle || ':' || today::text)
    limit goal
  loop
    mins := 240 + (('x' || substr(md5('bob-at:' || r.handle || ':' || today::text), 1, 7))::bit(28)::int % 421);  -- 4:00am..11:00am
    at_time := (today::timestamp + make_interval(mins => mins)) at time zone 'America/New_York';
    if now() >= at_time then
      insert into porch_bob_high_fives (user_id, day, created_at) values (r.user_id, today, at_time)
      on conflict do nothing;
      get diagnostics n = row_count; added := added + n;
    end if;
  end loop;
  return added;
end $function$;
