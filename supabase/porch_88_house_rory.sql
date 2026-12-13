-- ============================================================
-- THE PORCH, STEP 88: HOUSE ACCOUNT NOTES + RORY AFTER HOURS. 13 Dec 2026.
-- Run in the RECOVERY MISFITS Supabase project. SAFE TO RUN AS MANY TIMES AS YOU LIKE.
--
-- Mike: "chat dropped the first house account in" ... "yes".
-- 1. house_accounts: a private list of the house accounts made from a ChatGPT ZIP, with the
--    character notes (persona) ChatGPT uses to keep the voice the same next time. New table only.
--    Nobody can read it from the app.
-- 2. Rory After Hours (roryafterhours): a made-up character account, no email, no password
--    (same as burnpad and ohiopeersupporter). Public profile, can post, not a tester, not a moderator.
--    Welcome Matt and the welcome comment skip her.
-- 3. Her 10 posts go in porch_house_queue as 'held'. Held posts NEVER go up. They wait
--    for Mike to approve them and for times to be set.
-- Pictures live in the site at /assets/house/roryafterhours/ (pushed with git).
-- ============================================================

create table if not exists public.house_accounts (
  handle      text primary key,
  account_id  text unique not null,
  branded     boolean not null default false,
  persona     jsonb not null default '{}'::jsonb,
  source      text,
  created_at  timestamptz not null default now()
);
alter table public.house_accounts enable row level security;
revoke all on public.house_accounts from anon, authenticated;

alter table public.porch_house_queue add column if not exists ext_id text;
create unique index if not exists porch_house_queue_ext_id on public.porch_house_queue (ext_id) where ext_id is not null;
alter table public.porch_house_queue add column if not exists kind text;

do $$
declare u uuid; mail text := 'roryafterhours@rm.invalid';
begin
  select id into u from auth.users where email = mail;
  if u is null then
    u := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
      email_change, email_change_token_new, email_change_token_current, phone_change, phone_change_token,
      reauthentication_token, email_change_confirm_status, is_sso_user, is_anonymous)
    values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', mail, '', now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('sub', u::text, 'email', mail, 'email_verified', true, 'phone_verified', false),
      now(), now(), '', '', '', '', '', '', '', '', 0, false, false);
    insert into auth.identities (id, user_id, provider, provider_id, identity_data, created_at, updated_at)
    values (gen_random_uuid(), u, 'email', u::text,
      jsonb_build_object('sub', u::text, 'email', mail, 'email_verified', false, 'phone_verified', false), now(), now());
  end if;

  -- Welcome Matt and the welcome comment skip a house account
  insert into porch_greet (user_id, m_due, m_done, m_result, i_due, i_done, i_result, c_done, c_result)
  values (u, now(), now(), 'house account', now(), now(), 'house account', now(), 'house account')
  on conflict (user_id) do update set m_done = coalesce(porch_greet.m_done, now()), m_result = coalesce(porch_greet.m_result, 'house account'),
    i_done = coalesce(porch_greet.i_done, now()), i_result = coalesce(porch_greet.i_result, 'house account'),
    c_done = coalesce(porch_greet.c_done, now()), c_result = coalesce(porch_greet.c_result, 'house account');

  insert into porch_members (user_id, handle, real_name, bio, avatar_path, cover_path, verified_at, visibility, welcomed_at)
  values (u, 'roryafterhours', 'Rory After Hours', 'Coffee, thrift finds, Ohio weather and little wins for the newly sober. Ravenna, Ohio.',
    '/assets/house/roryafterhours/avatar.webp', '/assets/house/roryafterhours/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';

  -- greet row again in case the join trigger reset it
  update porch_greet set m_done = coalesce(m_done, now()), m_result = coalesce(m_result, 'house account'),
    i_done = coalesce(i_done, now()), i_result = coalesce(i_result, 'house account'),
    c_done = coalesce(c_done, now()), c_result = coalesce(c_result, 'house account') where user_id = u;
end $$;

insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('roryafterhours', 'house-roryafterhours', false, '{"editorial_persona": {"character": "Fictional adult woman in her late 20s with an auburn bob, olive beanie and thrifted hoodies; Ravenna is the editorial setting. Loves coffee, used books, rainy drives and low-key weekends. No asserted personal recovery history.", "personality": "A little awkward, warm, quietly stubborn, dry and encouraging.", "writing_style": "Conversational, brief, occasionally lowercase or punchy. Direct rather than inspirational-poster language.", "common_vocabulary": ["little wins", "well, alright", "one thing at a time", "coffee first"], "humor": "Dry observational humor, gentle sarcasm, absurd everyday comparisons.", "visual_style": "Unpolished cellphone snapshots, warm muted natural colors, handwritten notes and simple dark text memes.", "content_themes": ["newcomer encouragement", "everyday humor", "coffee", "thrift stores", "Northeast Ohio weather", "small wins", "quiet evenings"], "brand": "", "content_restrictions": "No claimed lived recovery experiences, sobriety dates, milestones, testimonials, medical advice, politics or real person likenesses. Welcomes all recovery paths. No automated engagement.", "notes": "Original synthetic portrait. Image posts are editorial illustrations. No public fictional label on the profile or posts (Mike, 13 Dec 2026)."}, "posting_preferences": {"timezone": "America/New_York", "posts_per_day_min": 1, "posts_per_day_max": 1, "days": "every day", "preferred_windows": [{"start": "07:00", "end": "10:00"}, {"start": "17:00", "end": "21:00"}]}, "city": "Ravenna", "state": "Ohio"}'::jsonb, 'rm-house-batch-rory-6f29e339cac1')
on conflict (handle) do update set persona = excluded.persona, source = excluded.source;

insert into public.porch_house_queue (handle, post_at, body, photo_paths, card_style, status, ext_id, kind, note)
select 'roryafterhours', now() + interval '3650 days', v.body, v.photos, v.card, 'held', v.ext, v.kind, 'ChatGPT draft, waiting on Mike'
from (values
  ('house-roryafterhours-0001', 'text', 'Northeast Ohio winter: put on a coat to take the trash out. Come back inside and immediately lose the coat. Repeat until April.', '{}'::text[], null),
  ('house-roryafterhours-0002', 'newcomer', 'Brand new here? You don’t need a perfect plan or a speech about your future. Being here today is enough to start.', '{}'::text[], null),
  ('house-roryafterhours-0003', 'meme', 'The unofficial early-recovery starter pack.', array['/assets/house/roryafterhours/posts/03.webp']::text[], null),
  ('house-roryafterhours-0004', 'text', 'A thrift store mug is somehow twice as good as a new one. Especially if it looks like it belonged to somebody’s grandma.', '{}'::text[], null),
  ('house-roryafterhours-0005', 'reflection', 'There’s a strange middle ground between the life you don’t want anymore and the one you haven’t figured out yet. It doesn’t have to be pretty. There’s room to learn as you go.', '{}'::text[], null),
  ('house-roryafterhours-0006', 'photo', 'A little coffee appreciation. The unofficial beverage of figuring things out.', array['/assets/house/roryafterhours/posts/06.webp']::text[], null),
  ('house-roryafterhours-0007', 'quote', 'You’re allowed to be a beginner at having a better life.', '{}'::text[], 3),
  ('house-roryafterhours-0008', 'text', 'The Ohio weather app could save everybody some time by just saying “wear layers and good luck.”', '{}'::text[], null),
  ('house-roryafterhours-0009', 'meme', 'For anyone who feels behind.', array['/assets/house/roryafterhours/posts/09.webp']::text[], null),
  ('house-roryafterhours-0010', 'reflection', 'An ordinary evening can be a pretty big deal. No dramatic ending, no life-changing revelation. Just dinner, something on TV, and a chance to start fresh tomorrow.', '{}'::text[], null)
) as v(ext, kind, body, photos, card)
on conflict (ext_id) where ext_id is not null do nothing;

-- ---- what a correct result looks like: one row, account ready, 10 held, 0 waiting
select m.handle, m.real_name, m.visibility, m.verified_at is not null as can_post,
  exists (select 1 from porch_moderators o where o.user_id = m.user_id) as moderator,
  (select count(*) from porch_house_queue where handle = 'roryafterhours' and status = 'held') as held_drafts,
  (select count(*) from porch_house_queue where handle = 'roryafterhours' and status = 'waiting') as will_post
from porch_members m where m.handle = 'roryafterhours';
