-- ============================================================
-- THE PORCH, STEP 92: HOUSE ACCOUNT DRE, PAGE 1 (drepageone). 13 Dec 2026.
-- Run in the RECOVERY MISFITS Supabase project. SAFE TO RUN AS MANY TIMES AS YOU LIKE.
-- Same as step 88 (Rory): no email, no password, public, can post, not a tester or moderator,
-- Welcome Matt skips him. 17 posts go in porch_house_queue as 'held' (never post until Mike approves).
-- Mike: "only use the pic of the book on the table with the coffee the rest are messed up" — the sidewalk,
-- sneakers and mirror-selfie photo posts (0003, 0008, 0016) were left out; the 3 text memes stay.
-- The "Fictional RM editorial character." label ChatGPT put in the bio was taken off (Mike's standing rule).
-- Pictures live in the site at /assets/house/drepageone/ (pushed with git).
-- ============================================================
do $$
declare u uuid; mail text := 'drepageone@rm.invalid';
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
  values (u, 'drepageone', 'Dre, Page 1', 'Big Book jokes, bad coffee, good intentions. No face reveal. Akron, Ohio.',
    '/assets/house/drepageone/avatar.webp', '/assets/house/drepageone/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
  update porch_greet set m_done = coalesce(m_done, now()), m_result = coalesce(m_result, 'house account'),
    i_done = coalesce(i_done, now()), i_result = coalesce(i_result, 'house account'),
    c_done = coalesce(c_done, now()), c_result = coalesce(c_result, 'house account') where user_id = u;
end $$;

insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('drepageone', 'house-drepageone', false, '{"editorial_persona": {"character": "Fictional Black adult man, late 30s, charcoal hoodie, dark jeans and black-and-white sneakers. Face never visible; a worn navy hardcover book, coffee and simple everyday settings are recurring motifs. Akron is the editorial setting, not a claim about a real person.", "personality": "Quick-witted, friendly, irreverent about his own character concept, serious about kindness. Curious about the Big Book and how principles apply to ordinary life.", "writing_style": "Short, conversational, punchline first, occasional mock dialogue. Original jokes and brief reflections; no impersonation or invented lived experiences.", "common_vocabulary": ["hold up", "plot twist", "the book", "alright then"], "humor": "Dry observations, mock arguments with the ego, absurd comparisons, affectionate AA humor without stereotypes or ridicule of newcomers.", "visual_style": "Casual low-resolution phone-style images; no visible face from any angle. Books, mugs, shoes, back views and phone-obscured mirror shots. Generic settings, no recognizable local landmarks or real facility signs. Show only open book pages or page edges; never show the book cover.", "content_themes": ["Big Book", "AA humor", "newcomers", "humility", "honesty", "coffee", "ordinary life", "service"], "brand": "", "content_restrictions": "No false recovery history, testimonials, sobriety dates, medical or treatment advice, copied book passages, or automated engagement. Respect all recovery paths. No actual person likeness.", "notes": "Images illustrate the fictional character, not actual meetings or events. AA chapter titles checked against https://www.aa.org/the-big-book; original jokes and commentary, not attributed quotations. No public fictional label on the profile or posts (Mike, 13 Dec 2026). Mike rejected the sidewalk, sneakers/folding-chair and hooded mirror-selfie photos (13 Dec 2026); only the book + coffee mug photo was used."}, "posting_preferences": {"timezone": "America/New_York", "posts_per_day_min": 1, "posts_per_day_max": 1, "days": "every day", "preferred_windows": [{"start": "07:00", "end": "10:00"}, {"start": "18:00", "end": "21:00"}]}, "city": "Akron", "state": "Ohio"}'::jsonb, 'rm-house-drepageone-002-book-pages')
on conflict (handle) do update set persona = excluded.persona, source = excluded.source;

insert into public.porch_house_queue (handle, post_at, body, photo_paths, card_style, status, ext_id, kind, note)
select 'drepageone', now() + interval '3650 days', v.body, v.photos, v.card, 'held', v.ext, v.kind, 'ChatGPT draft, waiting on Mike'
from (values
  ('house-drepageone-0001', 'text', 'Big Book study is the only book club where the plot twist is that the problem might be you.', '{}'::text[], null::int),
  ('house-drepageone-0002', 'meme', 'Chapter 5 has a very inconvenient title.', array['/assets/house/drepageone/posts/02.webp']::text[], null::int),
  ('house-drepageone-0004', 'reflection', 'The Big Book puts a lot of emphasis on action. Understanding a principle and practicing it are two different things. Especially when the person in front of you is being extra annoying.', '{}'::text[], null::int),
  ('house-drepageone-0005', 'text', 'Ohio winter has three settings: gray, wet gray, and gray with attitude.', '{}'::text[], null::int),
  ('house-drepageone-0006', 'quote', 'An honest answer beats a beautifully rehearsed excuse.', '{}'::text[], 3),
  ('house-drepageone-0007', 'newcomer', 'If the Big Book feels like a lot at first, that makes sense. Nobody needs to pass a literature exam to belong.', '{}'::text[], null::int),
  ('house-drepageone-0009', 'text', 'Ego: I have a better plan.
Big Book: Interesting. How has that been working out?', '{}'::text[], null::int),
  ('house-drepageone-0010', 'meme', 'The chapter called How It Works really does lead somewhere uncomfortable.', array['/assets/house/drepageone/posts/10.webp']::text[], null::int),
  ('house-drepageone-0011', 'reflection', 'Working with others is a reminder that helping somebody does not require having all the answers. Sometimes listening is the useful part.', '{}'::text[], null::int),
  ('house-drepageone-0012', 'photo', 'The blue book and a mug that has seen better decades.', array['/assets/house/drepageone/posts/12.webp']::text[], null::int),
  ('house-drepageone-0013', 'text', 'A coffee pot with one tablespoon left in it is a character-building exercise.', '{}'::text[], null::int),
  ('house-drepageone-0014', 'quote', 'Being willing to learn is more useful than looking like you already know.', '{}'::text[], 3),
  ('house-drepageone-0015', 'reflection', 'We Agnostics makes room for questions about spirituality. There is something reassuring about not needing to have every question settled before exploring recovery.', '{}'::text[], null::int),
  ('house-drepageone-0017', 'meme', 'The equipment is excellent. The operator is a work in progress.', array['/assets/house/drepageone/posts/17.webp']::text[], null::int),
  ('house-drepageone-0018', 'text', 'If overthinking burned calories, the entire book study would be in the Olympics.', '{}'::text[], null::int),
  ('house-drepageone-0019', 'newcomer', 'New to recovery? You can be quiet, confused, nervous and still welcome. Nobody needs an impressive introduction.', '{}'::text[], null::int),
  ('house-drepageone-0020', 'reflection', 'Into Action is a pretty good title for a chapter. It leaves less room for the imaginary version of progress where all the work happens in somebody’s head.', '{}'::text[], null::int)
) as v(ext, kind, body, photos, card)
on conflict (ext_id) where ext_id is not null do nothing;

-- ---- what a correct result looks like: one row, can_post true, moderator false, 17 held
select m.handle, m.verified_at is not null as can_post,
  exists (select 1 from porch_moderators o where o.user_id = m.user_id) as moderator,
  (select count(*) from porch_house_queue where handle = 'drepageone' and status = 'held') as held_drafts
from porch_members m where m.handle = 'drepageone';
