-- porch_86_daily_left.sql  (8 Dec 2026)
-- The daily "what's left" email: memes and reels left for each site, 5 AM New York time.
-- The function is supabase/functions/daily-left. This is its once-a-day note and its timer.
-- Already run on the live database; this file is the record. Safe to run again.

create table if not exists public.daily_left_log (
  day date primary key,
  at  timestamptz not null default now()
);
alter table public.daily_left_log enable row level security;   -- no policies: the function only

select cron.unschedule('daily-left-email') where exists (select 1 from cron.job where jobname = 'daily-left-email');
select cron.schedule('daily-left-email', '3 * * * *', $$
  select net.http_post(
    url := 'https://rlytvfehbglsjfvprtbp.supabase.co/functions/v1/daily-left',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb
  );
$$);
