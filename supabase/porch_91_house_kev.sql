-- ============================================================
-- THE PORCH, STEP 91: HOUSE ACCOUNT KEV (kev). 13 Dec 2026.
-- Run in the RECOVERY MISFITS Supabase project. SAFE TO RUN AS MANY TIMES AS YOU LIKE.
-- Same as step 88 (Rory): no email, no password, public, can post, not a tester or moderator,
-- Welcome Matt skips him. His 10 posts go in porch_house_queue as 'held' (never post until Mike approves).
-- The "Recovery Misfits fictional character." label ChatGPT put in the bio was taken off (Mike's standing rule).
-- Pictures live in the site at /assets/house/kev/ (pushed with git).
-- ============================================================
do $$
declare u uuid; mail text := 'kev@rm.invalid';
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
  values (u, 'kev', 'Kev', 'Sober living humor, cheap coffee, football and keeping it simple. Canton, Ohio.',
    '/assets/house/kev/avatar.webp', '/assets/house/kev/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
  update porch_greet set m_done = coalesce(m_done, now()), m_result = coalesce(m_result, 'house account'),
    i_done = coalesce(i_done, now()), i_result = coalesce(i_result, 'house account'),
    c_done = coalesce(c_done, now()), c_result = coalesce(c_result, 'house account') where user_id = u;
end $$;

insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('kev', 'house-kev', false, '{"editorial_persona": {"character": "Fictional heavyset man in his early 40s, dark hair and salt-and-pepper beard, worn ball caps, hoodies and loose T-shirts. Set in an unnamed shared sober-living home in Canton, Ohio. Enjoys football, budget meals and bad jokes.", "personality": "Unassuming, warm, goofy, a little grumpy before coffee; speaks to newcomers as equals.", "writing_style": "Short casual sentences, occasional lowercase, plain English, occasional mild swearing. No polished inspirational speeches.", "common_vocabulary": ["man", "good enough", "coffee", "one thing at a time"], "humor": "Deadpan, ordinary household frustrations, self-aware but never cruel.", "visual_style": "Cheap older cellphone camera, slight blur, uneven indoor lighting, awkward candid framing, different expressions and outfits. Same recognizable character, no invented local landmarks.", "content_themes": ["sober living humor", "newcomer encouragement", "football", "coffee", "shared house chores", "budget meals", "ordinary small victories"], "brand": "", "content_restrictions": "No invented personal recovery history, sobriety dates, testimonials, identifiable real facilities or people, medical or legal advice, or automated engagement. Photographs are illustrations, not documentary evidence.", "notes": "Use the avatar and existing photo posts as references for future images. Vary facial expressions, posture, clothing, distance and camera angles. Do not claim that the pictured scenes occurred. No public fictional label on the profile or posts (Mike, 13 Dec 2026)."}, "posting_preferences": {"timezone": "America/New_York", "posts_per_day_min": 1, "posts_per_day_max": 1, "days": "every day", "preferred_windows": [{"start": "07:00", "end": "10:00"}, {"start": "18:00", "end": "21:00"}]}, "city": "Canton", "state": "Ohio"}'::jsonb, 'rm-house-kev-batch-001')
on conflict (handle) do update set persona = excluded.persona, source = excluded.source;

insert into public.porch_house_queue (handle, post_at, body, photo_paths, card_style, status, ext_id, kind, note)
select 'kev', now() + interval '3650 days', v.body, v.photos, v.card, 'held', v.ext, v.kind, 'ChatGPT draft, waiting on Mike'
from (values
  ('house-kev-0001', 'text', 'A sober house with one good coffee pot and six guys is basically a small government.', '{}'::text[], null::int),
  ('house-kev-0002', 'newcomer', 'New to this? You don’t have to be good at recovery yet. Nobody starts out knowing what the hell they’re doing.', '{}'::text[], null::int),
  ('house-kev-0003', 'photo', 'The unofficial uniform of not going anywhere tonight. Sweatpants.', array['/assets/house/kev/posts/03.webp']::text[], null::int),
  ('house-kev-0004', 'quote', 'A rough day sober is still a day worth keeping.', '{}'::text[], 3),
  ('house-kev-0005', 'text', 'Ohio football: a perfectly legal way to spend three hours questioning your choices.', '{}'::text[], null::int),
  ('house-kev-0006', 'reflection', 'There’s something decent about a quiet night, a clean shirt and knowing where your shoes are. The little ordinary stuff deserves some credit too.', '{}'::text[], null::int),
  ('house-kev-0007', 'photo', 'Hoodie season. Also known in Ohio as most of the year.', array['/assets/house/kev/posts/07.webp']::text[], null::int),
  ('house-kev-0008', 'quote', 'You can be a mess and still be moving in the right direction.', '{}'::text[], 3),
  ('house-kev-0009', 'text', 'The real test of patience is finding an empty ice cube tray in a shared freezer.', '{}'::text[], null::int),
  ('house-kev-0010', 'photo', 'Coffee and a half-decent conversation. Pretty good combination.', array['/assets/house/kev/posts/10.webp']::text[], null::int)
) as v(ext, kind, body, photos, card)
on conflict (ext_id) where ext_id is not null do nothing;

-- ---- what a correct result looks like: one row, can_post true, moderator false, 10 held
select m.handle, m.verified_at is not null as can_post,
  exists (select 1 from porch_moderators o where o.user_id = m.user_id) as moderator,
  (select count(*) from porch_house_queue where handle = 'kev' and status = 'held') as held_drafts
from porch_members m where m.handle = 'kev';
