-- ============================================================
-- THE PORCH, STEP 93: HOUSE ACCOUNT TASHA UNFILTERED (tashasaysso). 13 Dec 2026.
-- Run in the RECOVERY MISFITS Supabase project. SAFE TO RUN AS MANY TIMES AS YOU LIKE.
-- Same as step 88 (Rory): no email, no password, public, can post, not a tester or moderator,
-- Welcome Matt skips her. 20 posts go in porch_house_queue as 'held' (never post until Mike approves).
-- Username: Mike picked tashasaysso over ChatGPT's tashaunfiltered (reads as "Tashaun filtered").
-- The "Fictional RM editorial character." label ChatGPT put in the bio was taken off (Mike's standing rule).
-- Pictures live in the site at /assets/house/tashasaysso/ (pushed with git).
-- ============================================================
do $$
declare u uuid; mail text := 'tashasaysso@rm.invalid';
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
  values (u, 'tashasaysso', 'Tasha Unfiltered', 'Sober & Sexy energy, bargain mascara, big confidence and zero apologies. Salem, Ohio.',
    '/assets/house/tashasaysso/avatar.webp', '/assets/house/tashasaysso/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
  update porch_greet set m_done = coalesce(m_done, now()), m_result = coalesce(m_result, 'house account'),
    i_done = coalesce(i_done, now()), i_result = coalesce(i_result, 'house account'),
    c_done = coalesce(c_done, now()), c_result = coalesce(c_result, 'house account') where user_id = u;
end $$;

insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('tashasaysso', 'house-tashaunfiltered', false, '{"editorial_persona": {"character": "Invented adult woman, mid-to-late 30s, fuller figure, long wavy brown hair, nose hoop, natural skin texture, occasionally wears glasses. Salem is the editorial setting. Sober & Sexy-inspired humor about confidence, budget fashion and ordinary life.", "personality": "Outrageously confident, playful, outspoken, warm underneath the sass. Never puts other women down.", "writing_style": "Short conversational posts, occasional all caps for comic emphasis, punchlines, plainspoken encouragement.", "common_vocabulary": ["excuse me", "absolutely", "main character energy", "respectfully", "anyway"], "humor": "Self-aware exaggerated confidence, everyday absurdity, budget beauty, good-natured sarcasm.", "visual_style": "Casual cellphone pictures with imperfect lighting, ordinary clothes, different expressions and angles, no beauty retouching or recognizable local landmarks.", "content_themes": ["self-respect", "sober confidence", "body acceptance", "budget fashion", "everyday humor", "boundaries", "newcomer encouragement"], "brand": "Sober & Sexy", "content_restrictions": "No invented lived recovery experiences, actual milestones, testimonials, medical advice, explicit sexual content or automated engagement. Never make body size or appearance the target of ridicule.", "notes": "Synthetic character. Photographs are editorial illustrations, not documentation of a real member. Maintain continuity using original avatar, and vary expressions and angles. Username on the site is tashasaysso (Mike picked it over tashaunfiltered, 13 Dec 2026); keep account_id house-tashaunfiltered. No public fictional label on the profile or posts (Mike, 13 Dec 2026)."}, "posting_preferences": {"timezone": "America/New_York", "posts_per_day_min": 1, "posts_per_day_max": 1, "days": "every day", "preferred_windows": [{"start": "08:00", "end": "11:00"}, {"start": "17:00", "end": "21:00"}]}, "city": "Salem", "state": "Ohio"}'::jsonb, 'rm-house-tashaunfiltered-001')
on conflict (handle) do update set persona = excluded.persona, source = excluded.source;

insert into public.porch_house_queue (handle, post_at, body, photo_paths, card_style, status, ext_id, kind, note)
select 'tashasaysso', now() + interval '3650 days', v.body, v.photos, v.card, 'held', v.ext, v.kind, 'ChatGPT draft, waiting on Mike'
from (values
  ('house-tashaunfiltered-0001', 'text', 'Confidence level: wearing the good leggings to go absolutely nowhere.', '{}'::text[], null::int),
  ('house-tashaunfiltered-0002', 'photo', 'Laugh lines are just evidence of an excellent sense of humor. Obviously.', array['/assets/house/tashasaysso/posts/02.webp']::text[], null::int),
  ('house-tashaunfiltered-0003', 'quote', 'You do not have to become somebody else to become somebody you like.', '{}'::text[], 3),
  ('house-tashaunfiltered-0004', 'text', 'The price of mascara is getting a little too close to a monthly utility bill.', '{}'::text[], null::int),
  ('house-tashaunfiltered-0005', 'newcomer', 'Brand new to sobriety? You can show up exactly as you are. No makeover, big speech or perfect attitude required.', '{}'::text[], null::int),
  ('house-tashaunfiltered-0006', 'photo', 'A little pink cardigan. A whole lot of attitude.', array['/assets/house/tashasaysso/posts/06.webp']::text[], null::int),
  ('house-tashaunfiltered-0007', 'reflection', 'There is something attractive about a person who stops apologizing for taking up space. Confidence is not reserved for people who fit a certain size or look a certain way.', '{}'::text[], null::int),
  ('house-tashaunfiltered-0008', 'text', 'Respectfully, sweatpants are a lifestyle and not a cry for help.', '{}'::text[], null::int),
  ('house-tashaunfiltered-0009', 'meme', E'SOBER & SEXY\nNo filter. No hangover. No need for your approval.', '{}'::text[], 3),
  ('house-tashaunfiltered-0010', 'photo', 'Glasses on. Nonsense detector activated.', array['/assets/house/tashasaysso/posts/10.webp']::text[], null::int),
  ('house-tashaunfiltered-0011', 'text', 'Ohio winter fashion: whatever is clean, whatever is warm, and whatever still fits over the other two layers.', '{}'::text[], null::int),
  ('house-tashaunfiltered-0012', 'quote', 'A little less approval seeking. A whole lot more living.', '{}'::text[], 3),
  ('house-tashaunfiltered-0013', 'reflection', 'Looking good can be fun. Feeling comfortable in your own company is even better. Neither one needs anybody else to sign off on it.', '{}'::text[], null::int),
  ('house-tashaunfiltered-0014', 'photo', 'Iced coffee energy. The weather can mind its own business.', array['/assets/house/tashasaysso/posts/14.webp']::text[], null::int),
  ('house-tashaunfiltered-0015', 'text', 'Main character energy on a clearance-rack budget. Absolutely.', '{}'::text[], null::int),
  ('house-tashaunfiltered-0016', 'newcomer', 'You can be sober, awkward, loud, quiet, exhausted, funny, and still figuring it out. There is room for all of that here.', '{}'::text[], null::int),
  ('house-tashaunfiltered-0017', 'meme', E'TODAY’S LOOK:\nMessy hair.\nComfy clothes.\nRidiculously high self-respect.', '{}'::text[], 3),
  ('house-tashaunfiltered-0018', 'text', 'A $7 shirt and an unreasonable amount of confidence. That is an outfit.', '{}'::text[], null::int),
  ('house-tashaunfiltered-0019', 'quote', 'Being kind to yourself is not the same as settling for less.', '{}'::text[], 3),
  ('house-tashaunfiltered-0020', 'reflection', 'A fresh start does not require a new wardrobe, a different body or a dramatic announcement. Sometimes it is simply deciding that the life you have is worth showing up for.', '{}'::text[], null::int)
) as v(ext, kind, body, photos, card)
on conflict (ext_id) where ext_id is not null do nothing;

-- ---- what a correct result looks like: one row, can_post true, moderator false, 20 held
select m.handle, m.verified_at is not null as can_post,
  exists (select 1 from porch_moderators o where o.user_id = m.user_id) as moderator,
  (select count(*) from porch_house_queue where handle = 'tashasaysso' and status = 'held') as held_drafts
from porch_members m where m.handle = 'tashasaysso';
