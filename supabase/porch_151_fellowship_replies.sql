-- porch_151_fellowship_replies.sql (24 Dec 2026). Record for the fos-reply function (game plan step 2). Ran by Claude.
create table if not exists public.fos_replied (
  comment_id uuid primary key, handle text not null, status text not null check (status in ('replied','flagged','skipped')),
  reply_id uuid, note text, made_at timestamptz not null default now());
alter table public.fos_replied enable row level security;
revoke all on public.fos_replied from anon, authenticated;
select cron.unschedule('fos-reply') where exists (select 1 from cron.job where jobname = 'fos-reply');
select cron.schedule('fos-reply', '*/5 * * * *', $job$
  select net.http_post(url := 'https://rlytvfehbglsjfvprtbp.supabase.co/functions/v1/fos-reply',
    headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb);
$job$);
