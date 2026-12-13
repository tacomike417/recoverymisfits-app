-- ============================================================
-- THE PORCH, STEP 89: RORY AFTER HOURS, NEW YEAR BATCH. 13 Dec 2026.
-- Run in the RECOVERY MISFITS Supabase project. SAFE TO RUN AS MANY TIMES AS YOU LIKE.
-- 12 more posts for roryafterhours (0011-0022: 8 New Year posts, 4 selfies), loaded as 'held'.
-- Held posts NEVER go up until Mike approves them and times are set.
-- Pictures live in the site at /assets/house/roryafterhours/posts/ (pushed with git).
-- ============================================================
insert into public.porch_house_queue (handle, post_at, body, photo_paths, card_style, status, ext_id, kind, note)
select 'roryafterhours', now() + interval '3650 days', v.body, v.photos, v.card, 'held', v.ext, v.kind, 'ChatGPT draft, waiting on Mike'
from (values
  ('house-roryafterhours-0011', 'text', 'New year, same coffee mug. The goal is a sober January, not a whole new personality.', '{}'::text[], null::int),
  ('house-roryafterhours-0012', 'quote', 'A fresh start doesn’t require a dramatic announcement.', '{}'::text[], 3),
  ('house-roryafterhours-0013', 'newcomer', 'If January feels like a lot, shrink the plan. You don’t owe the whole year an answer today.', '{}'::text[], null::int),
  ('house-roryafterhours-0014', 'reflection', 'There’s something nice about a blank calendar. No need to fill it with promises. A little room for better choices is plenty.', '{}'::text[], null::int),
  ('house-roryafterhours-0015', 'text', 'New Year’s resolution: less chaos, more clean laundry. Ambitious, frankly.', '{}'::text[], null::int),
  ('house-roryafterhours-0016', 'quote', 'Leave a little space in the new year for the good stuff you can’t imagine yet.', '{}'::text[], 3),
  ('house-roryafterhours-0017', 'newcomer', 'A sober New Year doesn’t need fireworks. A quiet midnight and a clear morning sound pretty good.', '{}'::text[], null::int),
  ('house-roryafterhours-0018', 'text', 'No grand reinvention required. Just give the next good decision a fighting chance.', '{}'::text[], null::int),
  ('house-roryafterhours-0019', 'photo', 'Winter uniform: whatever keeps the wind out.', array['/assets/house/roryafterhours/posts/19.webp']::text[], null::int),
  ('house-roryafterhours-0020', 'photo', 'Coffee shop weather. Which, in Ohio, is most weather.', array['/assets/house/roryafterhours/posts/20.webp']::text[], null::int),
  ('house-roryafterhours-0021', 'photo', 'Thrift-store flannel season is a year-round commitment.', array['/assets/house/roryafterhours/posts/21.webp']::text[], null::int),
  ('house-roryafterhours-0022', 'photo', 'Ravenna in winter: pretty, but absolutely rude to your ears.', array['/assets/house/roryafterhours/posts/22.webp']::text[], null::int)
) as v(ext, kind, body, photos, card)
on conflict (ext_id) where ext_id is not null do nothing;

-- ---- what a correct result looks like: 12 held for the new batch
select count(*) as new_year_held from porch_house_queue where handle='roryafterhours' and status='held';
