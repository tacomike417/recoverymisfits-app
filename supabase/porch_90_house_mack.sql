-- ============================================================
-- THE PORCH, STEP 90: HOUSE ACCOUNT MACK ON BREAK (mackonbreak). 13 Dec 2026.
-- Run in the RECOVERY MISFITS Supabase project. SAFE TO RUN AS MANY TIMES AS YOU LIKE.
-- Same as step 88 (Rory): no email, no password, public, can post, not a tester or moderator,
-- Welcome Matt skips him. His 10 posts go in porch_house_queue as 'held' (never post until Mike approves).
-- The "Fictional RM house character." label ChatGPT put in the bio was taken off (Mike's standing rule).
-- Pictures live in the site at /assets/house/mackonbreak/ (pushed with git).
-- ============================================================
do $$
declare u uuid; mail text := 'mackonbreak@rm.invalid';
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
  insert into porch_greet (user_id, m_due, m_done, m_result, i_due, i_done, i_result, c_done, c_result)
  values (u, now(), now(), 'house account', now(), now(), 'house account', now(), 'house account')
  on conflict (user_id) do nothing;
  insert into porch_members (user_id, handle, real_name, bio, avatar_path, cover_path, verified_at, visibility, welcomed_at)
  values (u, 'mackonbreak', 'Mack on Break', 'Garage projects, cheap coffee, Ohio football and keeping life simple. Massillon, Ohio.',
    '/assets/house/mackonbreak/avatar.webp', '/assets/house/mackonbreak/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
  update porch_greet set m_done = coalesce(m_done, now()), m_result = coalesce(m_result, 'house account'),
    i_done = coalesce(i_done, now()), i_result = coalesce(i_result, 'house account'),
    c_done = coalesce(c_done, now()), c_result = coalesce(c_result, 'house account') where user_id = u;
end $$;

insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('mackonbreak', 'house-mackonbreak', false, '{"editorial_persona": {"character": "Invented man in his late 40s, stocky build, salt-and-pepper beard, worn navy ball cap, charcoal hoodie and olive work jacket. Massillon setting; likes garage projects, old tools, football, dogs and diner coffee. No invented employment or recovery history.", "personality": "Down-to-earth, quietly kind, practical, stubborn in a good way", "writing_style": "Short conversational sentences, blue-collar metaphors, occasional mild profanity, no lectures", "common_vocabulary": ["good enough", "cheap coffee", "one thing at a time", "hell of a start"], "humor": "Understated garage humor and Ohio weather jokes", "visual_style": "Natural unpolished cellphone photography, faded workwear, muted colors, garage textures and plain handwritten or high-contrast memes", "content_themes": ["newcomer encouragement", "sobriety", "everyday humor", "garage projects", "Ohio weather", "football", "small wins"], "brand": "", "content_restrictions": "No fabricated lived recovery claims, milestones, testimonials or real-person impersonation. No medical advice, politics or hashtags. Use generic scenery or verified real photographs for local landmarks; never invent recognizable local landmarks.", "notes": "Avatar is the visual reference for future images. Keep the voice grounded and welcoming to all recovery paths. No public fictional label on the profile or posts (Mike, 13 Dec 2026)."}, "posting_preferences": {"timezone": "America/New_York", "posts_per_day_min": 1, "posts_per_day_max": 1, "days": "every day", "preferred_windows": [{"start": "06:00", "end": "09:00"}, {"start": "17:00", "end": "20:00"}]}, "city": "Massillon", "state": "Ohio"}'::jsonb, 'rm-house-batch-mack-de30c5488148')
on conflict (handle) do update set persona = excluded.persona, source = excluded.source;

insert into public.porch_house_queue (handle, post_at, body, photo_paths, card_style, status, ext_id, kind, note)
select 'mackonbreak', now() + interval '3650 days', v.body, v.photos, v.card, 'held', v.ext, v.kind, 'ChatGPT draft, waiting on Mike'
from (values
  ('house-mackonbreak-0001', 'text', 'Ohio weather: scrape the windshield in the morning, open a window at lunch. Makes perfect sense.', '{}'::text[], null::int),
  ('house-mackonbreak-0002', 'newcomer', 'First time walking into a recovery meeting? You don’t need a speech. There’s room for you just as you are.', '{}'::text[], null::int),
  ('house-mackonbreak-0003', 'meme', 'Keep the job manageable. Today is enough.', array['/assets/house/mackonbreak/posts/03.webp']::text[], null::int),
  ('house-mackonbreak-0004', 'reflection', 'Not every loose bolt needs a whole new engine. Life can be like that too. Sometimes one small change is plenty for now.', '{}'::text[], null::int),
  ('house-mackonbreak-0005', 'photo', 'A quiet sky and a little room to think. Not a bad combination.', array['/assets/house/mackonbreak/posts/05.webp']::text[], null::int),
  ('house-mackonbreak-0006', 'text', 'A ten-millimeter socket should come with a tracking device. Somebody get on that.', '{}'::text[], null::int),
  ('house-mackonbreak-0007', 'quote', 'A little peace is worth a whole lot of work.', '{}'::text[], 3),
  ('house-mackonbreak-0008', 'meme', 'Ohio keeps us humble.', array['/assets/house/mackonbreak/posts/08.webp']::text[], null::int),
  ('house-mackonbreak-0009', 'reflection', 'It’s tempting to measure progress by the big stuff. An ordinary evening without chaos deserves some credit too.', '{}'::text[], null::int),
  ('house-mackonbreak-0010', 'text', 'The best part of football season is the optimism. It usually lasts until kickoff.', '{}'::text[], null::int)
) as v(ext, kind, body, photos, card)
on conflict (ext_id) where ext_id is not null do nothing;

-- ---- what a correct result looks like: one row, can_post true, moderator false, 10 held
select m.handle, m.verified_at is not null as can_post,
  exists (select 1 from porch_moderators o where o.user_id = m.user_id) as moderator,
  (select count(*) from porch_house_queue where handle = 'mackonbreak' and status = 'held') as held_drafts
from porch_members m where m.handle = 'mackonbreak';
