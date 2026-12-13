-- ============================================================
-- THE PORCH, STEP 94: HOUSE ACCOUNT DARLENE HAS OPINIONS (frontrowdarlene). 13 Dec 2026.
-- Run in the RECOVERY MISFITS Supabase project. SAFE TO RUN AS MANY TIMES AS YOU LIKE.
-- Same as step 88 (Rory): no email, no password, public, can post, not a tester or moderator,
-- Welcome Matt skips her. 69 posts go in porch_house_queue as 'held' (never post until Mike approves).
-- Username: Mike picked frontrowdarlene. From two ChatGPT ZIPs: posts 1-20 + the 50-post refill,
-- minus refill post 0048 (Ohio orange barrels vs buses), which Mike dropped as political.
-- The "Fictional RM editorial character." label ChatGPT put in the bio was taken off (Mike's standing rule).
-- Pictures live in the site at /assets/house/frontrowdarlene/ (pushed with git).
-- ============================================================
do $$
declare u uuid; mail text := 'frontrowdarlene@rm.invalid';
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
  values (u, 'frontrowdarlene', 'Darlene Has Opinions', 'Strong coffee, stronger opinions. Recovery talk without the sugar coating. Barberton, Ohio.',
    '/assets/house/frontrowdarlene/avatar.webp', '/assets/house/frontrowdarlene/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
  update porch_greet set m_done = coalesce(m_done, now()), m_result = coalesce(m_result, 'house account'),
    i_done = coalesce(i_done, now()), i_result = coalesce(i_result, 'house account'),
    c_done = coalesce(c_done, now()), c_result = coalesce(c_result, 'house account') where user_id = u;
end $$;

insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('frontrowdarlene', 'house-darlenehasopinions', false, '{"editorial_persona": {"character": "Fictional woman in her early 60s, short gray hair, rectangular reading glasses, ordinary clothes, Barberton as editorial setting. Likes crosswords, strong coffee, old sitcoms and arguing about ideas. No asserted lived recovery history.", "personality": "Blunt, contrarian, impatient with platitudes, witty, opinionated, occasionally unexpectedly kind.", "writing_style": "Short direct sentences, dry rhetorical questions, occasional capitalized emphasis. Argues a position then leaves room for disagreement.", "common_vocabulary": ["Well now.", "Explain that one.", "Good grief.", "Unpopular opinion."], "humor": "Cranky observational humor; never targets a member or mocks a vulnerable person.", "visual_style": "Unpolished casual phone-camera images, varied expressions, ordinary domestic surroundings.", "content_themes": ["recovery culture debates", "accountability", "boundaries", "meeting etiquette", "everyday observations", "coffee", "newcomer dignity"], "brand": "", "content_restrictions": "no manufactured personal recovery experiences or milestones, no bait intended to harass or shame members, no disparagement of recovery pathways, no clinical advice, no politics, no automated interactions. Debate ideas rather than people.", "notes": "Generated images are illustrative, not actual events or locations. Username on the site is frontrowdarlene (Mike picked it, 13 Dec 2026); keep account_id house-darlenehasopinions. No public fictional label on the profile or posts (Mike, 13 Dec 2026). Mike dropped refill post 0048 (Ohio orange barrels vs buses) as political; keep it apolitical."}, "posting_preferences": {"timezone": "America/New_York", "posts_per_day_min": 1, "posts_per_day_max": 1, "days": "every day", "preferred_windows": [{"start": "08:00", "end": "11:00"}, {"start": "17:00", "end": "20:00"}]}, "city": "Barberton", "state": "Ohio"}'::jsonb, 'rm-house-darlene-f273d615033c + rm-house-darlene-refill-b1c2ed3dbfab')
on conflict (handle) do update set persona = excluded.persona, source = excluded.source;

insert into public.porch_house_queue (handle, post_at, body, photo_paths, card_style, status, ext_id, kind, note)
select 'frontrowdarlene', now() + interval '3650 days', v.body, v.photos, v.card, 'held', v.ext, v.kind, 'ChatGPT draft, waiting on Mike'
from (values
  ('house-darlenehasopinions-0001', 'text', 'Unpopular opinion: a meeting can be welcoming and still have terrible coffee. We can admit both.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0002', 'reflection', 'Accountability without compassion turns into a lecture. Compassion without accountability can turn into excuses. Where do you draw the line?', '{}'::text[], null::int),
  ('house-darlenehasopinions-0003', 'photo', 'The face of someone who has heard enough inspirational buzzwords for one morning.', array['/assets/house/frontrowdarlene/posts/03.webp']::text[], null::int),
  ('house-darlenehasopinions-0004', 'text', 'Is a meeting really a good place to give unsolicited relationship advice? Discuss. Preferably without writing a novel.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0005', 'quote', 'Being blunt is not a substitute for being right.', '{}'::text[], 3),
  ('house-darlenehasopinions-0006', 'text', 'Why is it called a quick announcement if it takes longer than the actual meeting?', '{}'::text[], null::int),
  ('house-darlenehasopinions-0007', 'newcomer', 'New people are allowed to ask why. If a question makes a room uncomfortable, that does not automatically make it a bad question.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0008', 'reflection', 'Not every disagreement is a resentment. Sometimes two people just disagree. Is there room for that in recovery spaces?', '{}'::text[], null::int),
  ('house-darlenehasopinions-0009', 'photo', 'Crosswords: an entire activity devoted to admitting you do not have all the answers. Imagine that.', array['/assets/house/frontrowdarlene/posts/09.webp']::text[], null::int),
  ('house-darlenehasopinions-0010', 'text', 'Hot take: a person can be good at quoting recovery literature and still be terrible at listening.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0011', 'quote', 'A boundary is about what you will do. It is not a remote control for somebody else.', '{}'::text[], 3),
  ('house-darlenehasopinions-0012', 'text', 'Why does every fitted sheet turn into a wrestling match? Modern science has failed us.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0013', 'reflection', 'Is advice more useful when someone actually asks for it? A little silence might do more good than a five-minute speech.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0014', 'photo', 'Occasionally even the grumpy department has a good laugh.', array['/assets/house/frontrowdarlene/posts/14.webp']::text[], null::int),
  ('house-darlenehasopinions-0015', 'text', 'Recovery humor can be hilarious. Making a newcomer the punch line is a different thing entirely.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0016', 'quote', 'You can change your mind without losing your dignity.', '{}'::text[], 3),
  ('house-darlenehasopinions-0017', 'text', 'A house full of adults and somehow the last person to use the coffee pot is never identified. Fascinating.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0018', 'reflection', 'Should someone have to agree with every idea in a recovery meeting to feel welcome there? Surely belonging and agreement are two different things.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0019', 'newcomer', 'Nobody needs to deliver an impressive share on their first visit. Showing up quietly is a perfectly respectable option.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0020', 'text', 'Well now. What is one recovery saying you love, and one you would happily retire? Debate the saying, not the person who likes it.', '{}'::text[], null::int)
) as v(ext, kind, body, photos, card)
on conflict (ext_id) where ext_id is not null do nothing;

insert into public.porch_house_queue (handle, post_at, body, photo_paths, card_style, status, ext_id, kind, note)
select 'frontrowdarlene', now() + interval '3650 days', v.body, v.photos, v.card, 'held', v.ext, v.kind, 'ChatGPT draft, waiting on Mike'
from (values
  ('house-darlenehasopinions-0021', 'text', 'If the meeting starts at seven, why are people still rearranging chairs at seven fifteen? Other people have jobs and buses to catch. Their time counts too.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0022', 'reflection', 'There is something backwards about demanding that a newcomer trust everybody immediately while telling them how badly addiction has damaged their judgment. Trust takes time.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0023', 'text', 'The person who volunteers to make coffee and the person who complains about the coffee seem to be two entirely different people. Every single time.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0024', 'text', 'Calling somebody selfish because they cannot afford to drive three people to a meeting is ridiculous. Gas does not run on spiritual principles.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0025', 'reflection', 'An apology followed by a detailed explanation of why the other person deserved it is not much of an apology. It is a defense with better stationery.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0026', 'text', 'A group conscience is not a group conscience if the same three people decide everything before the meeting even starts.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0027', 'text', 'Why is asking for an itemized expense report sometimes treated like a character defect? It is a reasonable question about money.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0028', 'reflection', 'People can take responsibility for their behavior without accepting responsibility for everything somebody else did to them. Those are very different things.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0029', 'text', 'If a sober house wants adults to act like adults, it ought to explain its rules to them like adults. Making up rules on the spot is not structure.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0030', 'text', 'Somebody having a car does not make them the community transportation department. Ask nicely and be willing to hear no.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0031', 'reflection', 'Making amends does not purchase access to another person. They still get to decide whether they want a relationship with you. That part gets conveniently left out.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0032', 'text', 'Nothing wrong with celebrating long-term sobriety. Plenty wrong with acting like the longest sober person automatically understands every subject in the room.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0033', 'text', 'A meeting announcement should not sound like an advertisement for somebody’s private business. There are other places to sell things.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0034', 'reflection', 'There is a difference between volunteering for service and being guilted into doing it. If the only acceptable answer is yes, quit pretending it is a request.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0035', 'text', 'If everybody wants newcomers to get involved, stop handing every interesting job to the same people who have done it for ten years.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0036', 'text', 'Good grief. It is possible to attend a meeting without giving everyone a running commentary on your phone screen.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0037', 'reflection', 'A sponsor can have good intentions and still be wrong about something. There ought to be room for that sentence without everyone getting defensive.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0038', 'text', 'Not every household disagreement needs an emergency meeting. Sometimes somebody simply needs to wash the damned skillet.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0039', 'text', 'Please explain why a person who works nights is considered less committed than someone whose schedule conveniently fits every meeting.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0040', 'reflection', 'If somebody tells you something privately, that is not permission to turn it into an anonymous example in your next share. People can still recognize their own lives.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0041', 'text', 'An empty pot sitting on a hot burner is not a spiritual lesson. Turn the thing off.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0042', 'text', 'Being the loudest person at a business meeting is a talent, apparently. Listening to the quieter people might be a more useful one.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0043', 'reflection', 'Recovery should not be a competition over who suffered most. Nobody needs to produce a sufficiently terrible past to deserve help.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0044', 'text', 'There is nothing particularly humble about announcing how humble you are every time you get a microphone.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0045', 'text', 'Some folks want everyone to pitch in, right up until somebody has a different idea about how to do it.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0046', 'reflection', 'A person returning after a relapse deserves a welcome, not a public investigation. Curiosity is not always kindness.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0047', 'text', 'If the basket is voluntary, stop staring at people while it goes around. You cannot see their bank balance from across the room.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0049', 'reflection', 'Honesty is not an excuse to dump every unkind thought on somebody. Sometimes the honest thing to admit is that you are irritated and need to cool off.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0050', 'text', 'Why do some people announce an event as open to everyone and then arrange the whole thing so nobody without a car can get there?', '{}'::text[], null::int),
  ('house-darlenehasopinions-0051', 'text', 'If the group voted on something, respect the vote. Losing does not mean you get to hold a second meeting in the parking lot.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0052', 'reflection', 'Forgiveness is a personal matter. Pressuring someone to forgive on your timetable can be another way of making their pain about you.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0053', 'text', 'It is amazing how quickly a discussion about gratitude can turn into a contest over whose way of doing recovery is superior. What happened to the topic?', '{}'::text[], null::int),
  ('house-darlenehasopinions-0054', 'text', 'The person doing the dishes after a meeting is providing a service. So is the person putting away the chairs. Neither needs a speech about it.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0055', 'reflection', 'There is a lot of talk about acceptance until somebody has a different religious belief or none at all. Then acceptance suddenly comes with fine print.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0056', 'text', 'A twenty-minute introduction about keeping your share brief is a special kind of comedy.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0057', 'text', 'You cannot expect somebody to remember a dozen unwritten house rules. Put them on paper. This is not a treasure hunt.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0058', 'reflection', 'Somebody choosing a different recovery program is not a personal rejection of yours. Why does that bother people so much?', '{}'::text[], null::int),
  ('house-darlenehasopinions-0059', 'text', 'I have no patience for the idea that being exhausted is a moral failure. People have children, double shifts and lives outside the meeting room.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0060', 'text', 'If the only time the group discusses accessibility is when somebody complains, perhaps that is part of the problem.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0061', 'reflection', 'Support and supervision are not the same thing. It is worth asking when accountability starts becoming an excuse to monitor every detail of another adult’s life.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0062', 'text', 'No, the newcomer does not owe the room a detailed explanation of their arrest, divorce or family situation. It is a meeting, not a deposition.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0063', 'text', 'A person should not have to buy a ticket to an expensive banquet to feel included in a recovery community.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0064', 'reflection', 'Being reliable is not the same as being available every hour of the day. People who never respect your time will sometimes call it a boundary problem when you finally do.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0065', 'text', 'If you promised to unlock the meeting room, unlock the meeting room. The committee does not need a philosophical explanation for why everybody stood outside in the cold.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0066', 'text', 'A job title does not automatically make someone a good listener. Neither does a stack of certificates. Pay attention to how people are treated.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0067', 'reflection', 'A person can be grateful to have a place to live and still have a legitimate complaint about the conditions. Gratitude does not make broken plumbing work.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0068', 'text', 'Well now. Everybody wants a friendly community until somebody points out that the jokes are only funny to the people who already belong.', '{}'::text[], null::int),
  ('house-darlenehasopinions-0069', 'text', 'If the whole discussion is about somebody who is not in the room to answer for themselves, what exactly are we accomplishing?', '{}'::text[], null::int),
  ('house-darlenehasopinions-0070', 'reflection', 'What bothers me about the phrase “we are all equal here” is how often the people with the most influence are the least willing to be questioned. Equality ought to survive a difficult conversation.', '{}'::text[], null::int)
) as v(ext, kind, body, photos, card)
on conflict (ext_id) where ext_id is not null do nothing;

-- ---- what a correct result looks like: one row, can_post true, moderator false, 69 held
select m.handle, m.verified_at is not null as can_post,
  exists (select 1 from porch_moderators o where o.user_id = m.user_id) as moderator,
  (select count(*) from porch_house_queue where handle = 'frontrowdarlene' and status = 'held') as held_drafts
from porch_members m where m.handle = 'frontrowdarlene';
