-- PORCH 84: MEME OF THE DAY TIMER (7 Dec 2026). Already applied -- kept here as the record.
-- Moves the Recovery Misfits meme of the day (Instagram, Facebook, Story via Buffer)
-- off Mike's computer. Wakes the misfits-post function every hour at :05; the
-- function only posts in the 10 AM New York hour, once a day.
select cron.schedule(
  'misfits-meme-of-the-day',
  '5 * * * *',
  $$ select net.http_post(
       url := 'https://rlytvfehbglsjfvprtbp.functions.supabase.co/misfits-post',
       headers := '{"Content-Type":"application/json"}'::jsonb,
       body := '{}'::jsonb,
       timeout_milliseconds := 120000); $$
);
-- To switch it off:  select cron.unschedule('misfits-meme-of-the-day');
-- To test without posting: call .../misfits-post?check=1
