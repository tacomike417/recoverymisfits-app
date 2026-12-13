-- porch_87_house_queue.sql  (12 Dec 2026, Mike)
-- THE HOUSE POST QUEUE. Any house account gets a list of posts, each with its own
-- day and time. porch-queue puts each one up when its time comes. Members never see
-- this list; only the posts show up on the Porch.
--   - one row = one post (words, a picture, or both)
--   - posted_at gets filled in when it goes up, so nothing goes up twice
--   - a post more than 2 days late is skipped and marked 'missed', never dumped late
-- A knock every hour at :02 runs the porch-queue function (supabase/functions/porch-queue),
-- so a post lands within a few minutes of its time. porch-daily is not touched.

create table if not exists public.porch_house_queue (
  id          bigint generated always as identity primary key,
  handle      text not null,
  post_at     timestamptz not null,
  body        text,
  photo_paths text[] not null default '{}',
  card_style  int,
  note        text,
  posted_at   timestamptz,
  post_id     uuid,
  status      text not null default 'waiting' check (status in ('waiting','posted','missed','held')),
  made_at     timestamptz not null default now(),
  check (coalesce(char_length(body), 0) > 0 or cardinality(photo_paths) > 0)
);
create index if not exists porch_house_queue_due on public.porch_house_queue (status, post_at);
alter table public.porch_house_queue enable row level security;
revoke all on public.porch_house_queue from anon, authenticated;

select cron.unschedule('porch-house-queue') where exists (select 1 from cron.job where jobname = 'porch-house-queue');
select cron.schedule('porch-house-queue', '2 * * * *', $job$
  select net.http_post(
    url := 'https://rlytvfehbglsjfvprtbp.supabase.co/functions/v1/porch-queue',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb
  );
$job$);

select 'READY. The house queue is in place.' as status;
