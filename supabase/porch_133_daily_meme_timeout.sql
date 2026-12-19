-- porch_133 (19 Dec 2026, Porch Manager): porch-daily-meme cron call was hitting pg_net's 5 s default timeout
-- (16:00 and 17:00 UTC runs). Give it 60 s like the other Porch jobs. Applied live.
select cron.alter_job((select jobid from cron.job where jobname='porch-daily-meme'), command := $c$
  select net.http_post(
    url := 'https://rlytvfehbglsjfvprtbp.supabase.co/functions/v1/porch-daily',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$c$);
