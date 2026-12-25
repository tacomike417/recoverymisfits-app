-- porch_152: Jaywalker's Daily Big Book Study + reading streaks (Mike picked mockup A, 25 Dec 2026: "A all day").
-- porch_study: one row per study post (the card's pages, quote, takeaway, question).
-- porch_study_reads: one row per member per day they tapped "I READ TODAY'S PAGES".
-- Your streak is only ever shown to you. The public part is how many read today.

create table if not exists porch_study (
  post_id   uuid primary key references porch_posts(id) on delete cascade,
  day       date not null unique,
  day_no    int,
  step      int,
  pages     text,
  section   text,
  minutes   int,
  quote     text,
  quote_ref text,
  takeaway  text,
  ask       text,
  created_at timestamptz default now()
);
alter table porch_study enable row level security;
drop policy if exists study_read on porch_study;
create policy study_read on porch_study for select using (true);

create table if not exists porch_study_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null,
  read_at timestamptz default now(),
  primary key (user_id, day)
);
alter table porch_study_reads enable row level security;
drop policy if exists study_reads_own on porch_study_reads;
create policy study_reads_own on porch_study_reads for select using (auth.uid() = user_id);

create or replace function porch_study_today() returns date language sql stable as
$$ select (now() at time zone 'America/New_York')::date $$;

-- my streak: days in a row, counting back from today (or from yesterday if today isn't read yet)
create or replace function porch_study_me() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  u uuid := auth.uid();
  t date := porch_study_today();
  read_today boolean;
  d date;
  streak int := 0;
  best int := 0;
  run int := 0;
  prev date;
  r record;
  wk jsonb;
  mon date := t - ((extract(isodow from t)::int) - 1);
begin
  if u is null then return null; end if;
  select exists(select 1 from porch_study_reads where user_id = u and day = t) into read_today;
  d := case when read_today then t else t - 1 end;
  while exists(select 1 from porch_study_reads where user_id = u and day = d) loop
    streak := streak + 1; d := d - 1;
  end loop;
  for r in select day from porch_study_reads where user_id = u order by day loop
    if prev is not null and r.day = prev + 1 then run := run + 1; else run := 1; end if;
    if run > best then best := run; end if;
    prev := r.day;
  end loop;
  select jsonb_agg(jsonb_build_object('d', g::date,
           'read', exists(select 1 from porch_study_reads where user_id = u and day = g::date)) order by g)
    into wk from generate_series(mon, mon + 6, interval '1 day') g;
  return jsonb_build_object('today', t, 'read_today', read_today, 'streak', streak, 'best', best, 'week', wk);
end $$;

-- tap the button: counts for today only
create or replace function porch_study_mark() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return null; end if;
  insert into porch_study_reads(user_id, day) values (auth.uid(), porch_study_today()) on conflict do nothing;
  return porch_study_me();
end $$;

-- the public part: how many read on a day, and how many are on a 30-day streak
create or replace function porch_study_count(p_day date) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'read', (select count(*) from porch_study_reads where day = p_day),
    'streak30', (select count(*) from (
        select user_id from porch_study_reads
        where day > p_day - 30 and day <= p_day
        group by user_id having count(*) = 30) s));
$$;

grant execute on function porch_study_me() to authenticated;
grant execute on function porch_study_mark() to authenticated;
grant execute on function porch_study_count(date) to anon, authenticated;
