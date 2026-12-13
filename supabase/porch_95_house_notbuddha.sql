-- ============================================================
-- THE PORCH, STEP 95: BRANDED HOUSE ACCOUNT "I CAN'T BELIEVE IT'S NOT BUDDHA" (notbuddha). 13 Dec 2026.
-- Run in the RECOVERY MISFITS Supabase project. SAFE TO RUN AS MANY TIMES AS YOU LIKE.
-- A branded account (no house icon): no email, no password, public, can post, not a tester or
-- moderator, Welcome Matt skips it. 75 meme posts go in porch_house_queue as 'held'
-- (never post until Mike approves). ChatGPT's proposed 2027 date is kept in each post's note.
-- Pictures live in the site at /assets/house/notbuddha/ (pushed with git).
-- ============================================================
do $$
declare u uuid; mail text := 'notbuddha@rm.invalid';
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
  values (u, 'notbuddha', 'I Can''t Believe It''s Not Buddha', 'A little wisdom, a little wit. Original Buddha-inspired sayings, not actual Buddha quotations. A Recovery Misfits editorial series.',
    '/assets/house/notbuddha/avatar.webp', '/assets/house/notbuddha/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
  update porch_greet set m_done = coalesce(m_done, now()), m_result = coalesce(m_result, 'house account'),
    i_done = coalesce(i_done, now()), i_result = coalesce(i_result, 'house account'),
    c_done = coalesce(c_done, now()), c_result = coalesce(c_result, 'house account') where user_id = u;
end $$;

insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('notbuddha', 'house-notbuddha', true, '{"editorial_persona": {"character": "A branded Recovery Misfits editorial series, not a person or religious authority.", "personality": "Calm, observant, compassionate, lightly irreverent.", "writing_style": "Original short aphorisms that feel contemplative and occasionally wry, never attributed to the historical Buddha.", "common_vocabulary": ["peace", "kindness", "patience", "letting go", "attention"], "humor": "Quiet, dry, everyday wisdom with occasional twists.", "visual_style": "Square warm tan parchment; dark centered serif quote; one blue and yellow signature under quote; seated golden Buddha and misty mountains below. No second corner logo, no registration mark. Avatar is just the Buddha face, cover is unlettered art.", "content_themes": ["letting go", "resentments", "mindfulness", "acceptance", "humility", "compassion", "recovery-adjacent wisdom", "everyday humor"], "brand": "I Can''t Believe It''s Not Buddha", "content_restrictions": "Original editorial sayings, not authentic Buddha quotes. No invented recovery experience, medical or religious authority claims, or personal attacks.", "notes": "Claude: Create one branded publishing account (branded=true) using existing importer. All 75 posts are drafts with specific proposed publish_at dates across calendar year 2027, roughly every 4–5 days at 8:30 AM Eastern. Preserve dates on approval; if a date has passed at import time, prompt Mike to reschedule remaining drafts, do not backdate. No profile badge changes or site redesign required. All post graphics use a single consistent approved template. The brand is an independent parody, not affiliated with a spread manufacturer. Loaded 13 Dec 2026 as held; the Porch timer posts at :02 past the hour, so 8:30 AM proposals are rescheduled on the hour when Mike approves."}, "posting_preferences": {"timezone": "America/New_York", "posts_per_day_min": 1, "posts_per_day_max": 1, "days": "2 per week", "preferred_windows": [{"start": "08:00", "end": "09:00"}]}, "city": "Alliance", "state": "Ohio"}'::jsonb, 'rm-house-notbuddha-2027-001')
on conflict (handle) do update set persona = excluded.persona, source = excluded.source, branded = true;

insert into public.porch_house_queue (handle, post_at, body, photo_paths, card_style, status, ext_id, kind, note)
select 'notbuddha', now() + interval '3650 days', v.body, v.photos, v.card, 'held', v.ext, v.kind, v.note
from (values
  ('house-notbuddha-0001', 'meme', 'Peace begins when you stop arguing with every fool inside your own head.', array['/assets/house/notbuddha/posts/001.webp']::text[], null::int, 'ChatGPT proposed 2027-01-03'),
  ('house-notbuddha-0002', 'meme', 'A quiet morning is worth more than a victorious argument.', array['/assets/house/notbuddha/posts/002.webp']::text[], null::int, 'ChatGPT proposed 2027-01-08'),
  ('house-notbuddha-0003', 'meme', 'The mind is a noisy neighbor. You do not have to answer the door.', array['/assets/house/notbuddha/posts/003.webp']::text[], null::int, 'ChatGPT proposed 2027-01-13'),
  ('house-notbuddha-0004', 'meme', 'Let the day be difficult without deciding that your life is difficult.', array['/assets/house/notbuddha/posts/004.webp']::text[], null::int, 'ChatGPT proposed 2027-01-18'),
  ('house-notbuddha-0005', 'meme', 'The person you are becoming needs room to breathe, not another deadline.', array['/assets/house/notbuddha/posts/005.webp']::text[], null::int, 'ChatGPT proposed 2027-01-22'),
  ('house-notbuddha-0006', 'meme', 'You can put down a grudge without picking up a friendship.', array['/assets/house/notbuddha/posts/006.webp']::text[], null::int, 'ChatGPT proposed 2027-01-27'),
  ('house-notbuddha-0007', 'meme', 'Some doors close because you finally stopped holding them open.', array['/assets/house/notbuddha/posts/007.webp']::text[], null::int, 'ChatGPT proposed 2027-02-01'),
  ('house-notbuddha-0008', 'meme', 'If you must carry something from yesterday, carry the lesson, not the furniture.', array['/assets/house/notbuddha/posts/008.webp']::text[], null::int, 'ChatGPT proposed 2027-02-06'),
  ('house-notbuddha-0009', 'meme', 'The mountain does not ask the traveler how fast they climbed.', array['/assets/house/notbuddha/posts/009.webp']::text[], null::int, 'ChatGPT proposed 2027-02-11'),
  ('house-notbuddha-0010', 'meme', 'A little silence can save you from a very long apology.', array['/assets/house/notbuddha/posts/010.webp']::text[], null::int, 'ChatGPT proposed 2027-02-16'),
  ('house-notbuddha-0011', 'meme', 'An empty calendar is not an empty life.', array['/assets/house/notbuddha/posts/011.webp']::text[], null::int, 'ChatGPT proposed 2027-02-21'),
  ('house-notbuddha-0012', 'meme', 'When the mind demands an answer, sometimes the wisest reply is breakfast.', array['/assets/house/notbuddha/posts/012.webp']::text[], null::int, 'ChatGPT proposed 2027-02-26'),
  ('house-notbuddha-0013', 'meme', 'You cannot make the river hurry by shouting at the water.', array['/assets/house/notbuddha/posts/013.webp']::text[], null::int, 'ChatGPT proposed 2027-03-02'),
  ('house-notbuddha-0014', 'meme', 'Be kind to the version of you that did not know what you know now.', array['/assets/house/notbuddha/posts/014.webp']::text[], null::int, 'ChatGPT proposed 2027-03-07'),
  ('house-notbuddha-0015', 'meme', 'An apology opens a door. Changed behavior walks through it.', array['/assets/house/notbuddha/posts/015.webp']::text[], null::int, 'ChatGPT proposed 2027-03-12'),
  ('house-notbuddha-0016', 'meme', 'You need not attend every argument to which you are invited.', array['/assets/house/notbuddha/posts/016.webp']::text[], null::int, 'ChatGPT proposed 2027-03-17'),
  ('house-notbuddha-0017', 'meme', 'A calm life may look unimpressive to those who mistake noise for meaning.', array['/assets/house/notbuddha/posts/017.webp']::text[], null::int, 'ChatGPT proposed 2027-03-22'),
  ('house-notbuddha-0018', 'meme', 'There is no shame in walking slowly through unfamiliar territory.', array['/assets/house/notbuddha/posts/018.webp']::text[], null::int, 'ChatGPT proposed 2027-03-27'),
  ('house-notbuddha-0019', 'meme', 'Not every feeling is a prophecy. Some are merely passing weather.', array['/assets/house/notbuddha/posts/019.webp']::text[], null::int, 'ChatGPT proposed 2027-04-01'),
  ('house-notbuddha-0020', 'meme', 'What you practice in ordinary moments will meet you in extraordinary ones.', array['/assets/house/notbuddha/posts/020.webp']::text[], null::int, 'ChatGPT proposed 2027-04-05'),
  ('house-notbuddha-0021', 'meme', 'You can forgive the past without giving it a key to your house.', array['/assets/house/notbuddha/posts/021.webp']::text[], null::int, 'ChatGPT proposed 2027-04-10'),
  ('house-notbuddha-0022', 'meme', 'Water the life you want, not the weeds you recognize.', array['/assets/house/notbuddha/posts/022.webp']::text[], null::int, 'ChatGPT proposed 2027-04-15'),
  ('house-notbuddha-0023', 'meme', 'Even a good intention can become a burden when it refuses to listen.', array['/assets/house/notbuddha/posts/023.webp']::text[], null::int, 'ChatGPT proposed 2027-04-20'),
  ('house-notbuddha-0024', 'meme', 'The urge to explain yourself is not always a reason to speak.', array['/assets/house/notbuddha/posts/024.webp']::text[], null::int, 'ChatGPT proposed 2027-04-25'),
  ('house-notbuddha-0025', 'meme', 'Sometimes the most generous thing you can offer is your full attention.', array['/assets/house/notbuddha/posts/025.webp']::text[], null::int, 'ChatGPT proposed 2027-04-30'),
  ('house-notbuddha-0026', 'meme', 'The day you stop rehearsing revenge is a day you get back.', array['/assets/house/notbuddha/posts/026.webp']::text[], null::int, 'ChatGPT proposed 2027-05-05'),
  ('house-notbuddha-0027', 'meme', 'Let your mistakes become teachers, not permanent roommates.', array['/assets/house/notbuddha/posts/027.webp']::text[], null::int, 'ChatGPT proposed 2027-05-09'),
  ('house-notbuddha-0028', 'meme', 'A tree does not apologize for taking a season to grow.', array['/assets/house/notbuddha/posts/028.webp']::text[], null::int, 'ChatGPT proposed 2027-05-14'),
  ('house-notbuddha-0029', 'meme', 'There is wisdom in knowing when the conversation is finished.', array['/assets/house/notbuddha/posts/029.webp']::text[], null::int, 'ChatGPT proposed 2027-05-19'),
  ('house-notbuddha-0030', 'meme', 'You cannot enjoy the tea while arguing with the kettle.', array['/assets/house/notbuddha/posts/030.webp']::text[], null::int, 'ChatGPT proposed 2027-05-24'),
  ('house-notbuddha-0031', 'meme', 'You are allowed to begin again without a grand announcement.', array['/assets/house/notbuddha/posts/031.webp']::text[], null::int, 'ChatGPT proposed 2027-05-29'),
  ('house-notbuddha-0032', 'meme', 'When everything feels urgent, remember that not everything is important.', array['/assets/house/notbuddha/posts/032.webp']::text[], null::int, 'ChatGPT proposed 2027-06-03'),
  ('house-notbuddha-0033', 'meme', 'Gratitude does not require pretending that nothing hurts.', array['/assets/house/notbuddha/posts/033.webp']::text[], null::int, 'ChatGPT proposed 2027-06-08'),
  ('house-notbuddha-0034', 'meme', 'A boundary is not a punishment. It is a place for peace to live.', array['/assets/house/notbuddha/posts/034.webp']::text[], null::int, 'ChatGPT proposed 2027-06-13'),
  ('house-notbuddha-0035', 'meme', 'If the road is muddy, walk carefully. Do not curse the entire journey.', array['/assets/house/notbuddha/posts/035.webp']::text[], null::int, 'ChatGPT proposed 2027-06-17'),
  ('house-notbuddha-0036', 'meme', 'The need to be understood can be heavier than the misunderstanding itself.', array['/assets/house/notbuddha/posts/036.webp']::text[], null::int, 'ChatGPT proposed 2027-06-22'),
  ('house-notbuddha-0037', 'meme', 'A peaceful evening is a perfectly respectable achievement.', array['/assets/house/notbuddha/posts/037.webp']::text[], null::int, 'ChatGPT proposed 2027-06-27'),
  ('house-notbuddha-0038', 'meme', 'You can love someone and still leave their chaos where you found it.', array['/assets/house/notbuddha/posts/038.webp']::text[], null::int, 'ChatGPT proposed 2027-07-02'),
  ('house-notbuddha-0039', 'meme', 'Patience is making room for life to happen at its own speed.', array['/assets/house/notbuddha/posts/039.webp']::text[], null::int, 'ChatGPT proposed 2027-07-07'),
  ('house-notbuddha-0040', 'meme', 'Before you correct the whole world, check whether you have eaten lunch.', array['/assets/house/notbuddha/posts/040.webp']::text[], null::int, 'ChatGPT proposed 2027-07-12'),
  ('house-notbuddha-0041', 'meme', 'A new direction matters more than a perfect departure.', array['/assets/house/notbuddha/posts/041.webp']::text[], null::int, 'ChatGPT proposed 2027-07-17'),
  ('house-notbuddha-0042', 'meme', 'The past may knock. You are not required to invite it in.', array['/assets/house/notbuddha/posts/042.webp']::text[], null::int, 'ChatGPT proposed 2027-07-21'),
  ('house-notbuddha-0043', 'meme', 'Do not confuse an uncomfortable feeling with a wrong decision.', array['/assets/house/notbuddha/posts/043.webp']::text[], null::int, 'ChatGPT proposed 2027-07-26'),
  ('house-notbuddha-0044', 'meme', 'The best place to practice humility is where nobody is applauding.', array['/assets/house/notbuddha/posts/044.webp']::text[], null::int, 'ChatGPT proposed 2027-07-31'),
  ('house-notbuddha-0045', 'meme', 'You can miss the old road and still choose the new one.', array['/assets/house/notbuddha/posts/045.webp']::text[], null::int, 'ChatGPT proposed 2027-08-05'),
  ('house-notbuddha-0046', 'meme', 'Compassion begins when another person stops being an interruption.', array['/assets/house/notbuddha/posts/046.webp']::text[], null::int, 'ChatGPT proposed 2027-08-10'),
  ('house-notbuddha-0047', 'meme', 'When a thought takes up too much space, give your attention something kinder to do.', array['/assets/house/notbuddha/posts/047.webp']::text[], null::int, 'ChatGPT proposed 2027-08-15'),
  ('house-notbuddha-0048', 'meme', 'You do not owe yesterday another performance of the same mistake.', array['/assets/house/notbuddha/posts/048.webp']::text[], null::int, 'ChatGPT proposed 2027-08-20'),
  ('house-notbuddha-0049', 'meme', 'An ordinary cup of coffee can be a small ceremony of being present.', array['/assets/house/notbuddha/posts/049.webp']::text[], null::int, 'ChatGPT proposed 2027-08-25'),
  ('house-notbuddha-0050', 'meme', 'The peace you protect today is a gift to the person waking up tomorrow.', array['/assets/house/notbuddha/posts/050.webp']::text[], null::int, 'ChatGPT proposed 2027-08-29'),
  ('house-notbuddha-0051', 'meme', 'It is possible to be disappointed and still be decent.', array['/assets/house/notbuddha/posts/051.webp']::text[], null::int, 'ChatGPT proposed 2027-09-03'),
  ('house-notbuddha-0052', 'meme', 'You cannot repair a relationship by winning every sentence.', array['/assets/house/notbuddha/posts/052.webp']::text[], null::int, 'ChatGPT proposed 2027-09-08'),
  ('house-notbuddha-0053', 'meme', 'Some lessons arrive quietly because you have finally stopped shouting.', array['/assets/house/notbuddha/posts/053.webp']::text[], null::int, 'ChatGPT proposed 2027-09-13'),
  ('house-notbuddha-0054', 'meme', 'The world will survive a message you decide not to send.', array['/assets/house/notbuddha/posts/054.webp']::text[], null::int, 'ChatGPT proposed 2027-09-18'),
  ('house-notbuddha-0055', 'meme', 'Leave a little space between what happens and what you make of it.', array['/assets/house/notbuddha/posts/055.webp']::text[], null::int, 'ChatGPT proposed 2027-09-23'),
  ('house-notbuddha-0056', 'meme', 'You can admit you are lost without declaring the journey a failure.', array['/assets/house/notbuddha/posts/056.webp']::text[], null::int, 'ChatGPT proposed 2027-09-28'),
  ('house-notbuddha-0057', 'meme', 'The mind likes certainty. Life seems to have misplaced the paperwork.', array['/assets/house/notbuddha/posts/057.webp']::text[], null::int, 'ChatGPT proposed 2027-10-02'),
  ('house-notbuddha-0058', 'meme', 'Kindness is not less powerful because it goes unnoticed.', array['/assets/house/notbuddha/posts/058.webp']::text[], null::int, 'ChatGPT proposed 2027-10-07'),
  ('house-notbuddha-0059', 'meme', 'There is nothing small about choosing not to repeat an old harm.', array['/assets/house/notbuddha/posts/059.webp']::text[], null::int, 'ChatGPT proposed 2027-10-12'),
  ('house-notbuddha-0060', 'meme', 'When you stop measuring your life against another, your own begins to come into focus.', array['/assets/house/notbuddha/posts/060.webp']::text[], null::int, 'ChatGPT proposed 2027-10-17'),
  ('house-notbuddha-0061', 'meme', 'The person who listens to learn hears more than the person listening to win.', array['/assets/house/notbuddha/posts/061.webp']::text[], null::int, 'ChatGPT proposed 2027-10-22'),
  ('house-notbuddha-0062', 'meme', 'A slower answer is often a kinder answer.', array['/assets/house/notbuddha/posts/062.webp']::text[], null::int, 'ChatGPT proposed 2027-10-27'),
  ('house-notbuddha-0063', 'meme', 'Not every closed chapter needs a final explanation.', array['/assets/house/notbuddha/posts/063.webp']::text[], null::int, 'ChatGPT proposed 2027-11-01'),
  ('house-notbuddha-0064', 'meme', 'You can take responsibility without carrying shame as luggage.', array['/assets/house/notbuddha/posts/064.webp']::text[], null::int, 'ChatGPT proposed 2027-11-05'),
  ('house-notbuddha-0065', 'meme', 'The future does not require you to solve it before going to bed.', array['/assets/house/notbuddha/posts/065.webp']::text[], null::int, 'ChatGPT proposed 2027-11-10'),
  ('house-notbuddha-0066', 'meme', 'A good life is built in moments that rarely make good stories.', array['/assets/house/notbuddha/posts/066.webp']::text[], null::int, 'ChatGPT proposed 2027-11-15'),
  ('house-notbuddha-0067', 'meme', 'Peace is not the absence of difficult people. It is learning not to become one.', array['/assets/house/notbuddha/posts/067.webp']::text[], null::int, 'ChatGPT proposed 2027-11-20'),
  ('house-notbuddha-0068', 'meme', 'You may set a burden down even if nobody agrees that it was heavy.', array['/assets/house/notbuddha/posts/068.webp']::text[], null::int, 'ChatGPT proposed 2027-11-25'),
  ('house-notbuddha-0069', 'meme', 'When you cannot change the weather, at least stop blaming the clouds.', array['/assets/house/notbuddha/posts/069.webp']::text[], null::int, 'ChatGPT proposed 2027-11-30'),
  ('house-notbuddha-0070', 'meme', 'To be useful is often more satisfying than to be impressive.', array['/assets/house/notbuddha/posts/070.webp']::text[], null::int, 'ChatGPT proposed 2027-12-05'),
  ('house-notbuddha-0071', 'meme', 'Let what is unfinished remain unfinished for one evening.', array['/assets/house/notbuddha/posts/071.webp']::text[], null::int, 'ChatGPT proposed 2027-12-10'),
  ('house-notbuddha-0072', 'meme', 'A mistake confessed is lighter than a mistake defended.', array['/assets/house/notbuddha/posts/072.webp']::text[], null::int, 'ChatGPT proposed 2027-12-14'),
  ('house-notbuddha-0073', 'meme', 'Give the present moment a chance before asking it to become something else.', array['/assets/house/notbuddha/posts/073.webp']::text[], null::int, 'ChatGPT proposed 2027-12-19'),
  ('house-notbuddha-0074', 'meme', 'You do not have to make a difficult year into a permanent identity.', array['/assets/house/notbuddha/posts/074.webp']::text[], null::int, 'ChatGPT proposed 2027-12-24'),
  ('house-notbuddha-0075', 'meme', 'May the next chapter be quieter, kinder, and a little less concerned with being right.', array['/assets/house/notbuddha/posts/075.webp']::text[], null::int, 'ChatGPT proposed 2027-12-29')
) as v(ext, kind, body, photos, card, note)
on conflict (ext_id) where ext_id is not null do nothing;

-- ---- what a correct result looks like: one row, can_post true, moderator false, 75 held
select m.handle, m.verified_at is not null as can_post,
  exists (select 1 from porch_moderators o where o.user_id = m.user_id) as moderator,
  (select count(*) from porch_house_queue where handle = 'notbuddha' and status = 'held') as held_drafts
from porch_members m where m.handle = 'notbuddha';
