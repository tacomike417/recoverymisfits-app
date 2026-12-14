-- porch_100_house_buzz.sql (14 Dec 2026, Mike: house accounts "liking stuff, commenting on stuff, brief comments,
-- little emoji comments... to kind of encourage other people to start using this thing so it doesn't look like a
-- dead social media thing")
-- ALREADY RUN on the live database by Claude on 14 Dec 2026. Kept here as the record.
--
-- porch_house_buzz   one row: the pause switch and how busy (about 25 likes and 8 comments a day, all of them together)
-- porch_house_buzz_log   every like and comment a house account made, for the morning email
-- The edge function porch-house-buzz does the work, once an hour, 8 AM to 11 PM New York time.
-- Nobody on the site can read or change either table (RLS on, no policies); only the server can.
create table if not exists public.porch_house_buzz (
  id int primary key default 1 check (id = 1),
  paused boolean not null default false,
  likes_per_day int not null default 25,
  comments_per_day int not null default 8
);
insert into public.porch_house_buzz (id) values (1) on conflict (id) do nothing;
alter table public.porch_house_buzz enable row level security;

create table if not exists public.porch_house_buzz_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  handle text not null,
  post_id uuid not null,
  kind text not null,           -- 'like' | 'comment'
  body text,
  how text                      -- 'canned' | 'claude' (comments only)
);
create index if not exists porch_house_buzz_log_at on public.porch_house_buzz_log (at);
create index if not exists porch_house_buzz_log_post on public.porch_house_buzz_log (post_id);
alter table public.porch_house_buzz_log enable row level security;

-- the hourly knock, at :41 so it doesn't pile onto the other jobs
select cron.unschedule('porch-house-buzz') where exists (select 1 from cron.job where jobname = 'porch-house-buzz');
select cron.schedule('porch-house-buzz', '41 * * * *', $$
  select net.http_post(
    url := 'https://rlytvfehbglsjfvprtbp.supabase.co/functions/v1/porch-house-buzz',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$$);
