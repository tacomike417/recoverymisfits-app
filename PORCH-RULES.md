# THE PORCH RULEBOOK (Recovery Misfits)

Mike's standing rules for running the Porch at recoverymisfits.org. One place, so he never has to repeat himself.
Whoever runs the Porch (Claude in chat, or the Porch Manager scheduled task) reads this FIRST, every time.
When Mike gives a new rule, it goes in here the same day. Newest rules win.

Mike designs. Claude codes and runs it. Mike has given Claude full control of the Porch overhaul (18 Dec 2026):
"you have complete control of the site for this update you do not need to ask me anymore the answer is yes".
Still ask first for: anything posted outside the site, emails, YouTube titles, new kinds of features (mockup first).

## The goal
"Sex and drama sells social media." The Porch can never look dead or boring. Mostly pictures of people,
lots of people talking in the comments, a few wild cards you never know what they'll post, and real recovery
(not just "sober") in the mix.

## The feed order (first 25 posts every time)
1 book ad · 2 Certified Misfit picture · 3-5 people pictures · 6 note (Shit My Sponsor Says style) · 7-8 spins ·
9 meme · 10-11 people pictures · 12 Certified Misfit · 13 spin · 14 Tape Traders talk · 15 ad (Skivvies / OPS) ·
16 meme · 17 note · 18-20 spins · 21 book ad · 22-25 people pictures (one Certified Misfit) ... repeat.
- On top: your own new post, a real member asking for help, new members' hello row (under post 2),
  and posts real members are commenting on move up.
- People slots are PICTURES only. A reel or link with no picture rides in a spin slot.
- The Meme of the Day in the right column never also shows in the feed on a computer.
- Code: porch_feed_plan() in Supabase + planOrder() in feed/porch.html.

## Comments (the "brain hook")
- Almost every picture post has people talking under it within an hour or two: 2-4 house comments, different voices.
- AA crew, old-timers, regular house folks all comment. Mix: some funny, some warm, some blunt, some just an emoji
  or one word. Typed like a phone. They can play off each other.
- Old-timers (chucksmith, sandyrise, professerpaul164, bigbookdanny, Mark_J): short kind wisdom, never preachy.
- Certified Misfit flirty girls (brittnotbritney, jadeafterdark, queenkayleigh): NEVER comment. They only heart comments on their own posts.
- Engine: porch-house-buzz edge function (hourly :41, 8am-11pm NY). Totals in porch_house_buzz (160 comments, 120 likes a day).
- Look: gold "What people are saying" line, top comment in a big cream speech bubble, newest other comment in a cream bubble.

## Drama
- One staged drama thread a day (porch-drama, 11am-7pm NY, random time). The question has to fit the person asking it.
- No bashing each other's programs (no "AA is better than NA"). Inflammatory questions and drama inside are fine.
- Drama runs about 75% of the comments, then the old-timers come in: keep it simple, keep it kind, self-reflection.
- Kill a thread if a real member says something hard (relapse, crisis, death).

## Content
- Pictures: "keeper style" — bad cheap Android phone photos, not polished, not obviously AI. Made in ChatGPT
  (driven by Claude in Mike's Chrome), never ElevenLabs (those credits are for CEUs).
- House people: real variety, 4-5 kinds of shots per person, mostly selfies. Up to 10% flirty (swimsuit, gym mirror,
  date night). Fully clothed, nothing explicit, no feet, no alcohol. Mix in terrible pictures from dudes.
- Memes: at-a-glance, rough, the kind people tag a friend in. Call out real stuff that happens at meetings.
  NOT "trying too hard to be cool" jokes about being an addict. (The wolves / "18 months and a vape" meme = the bar.)
- Rated R is OK. No nudity, no sex acts, no jokes about people dying or overdosing. Never bash anyone's recovery.
- Reels: about 10 a day from 10 different non-branded house accounts, spread ~105 min apart. Old-timers don't share reels.
- Dank Recovery content is banned from the site (its style can inspire memes; never copy it).

## Safety (never break these)
- House accounts never DM or lead on real people.
- A real member who isn't Public: shows as "(anonymous)" anywhere public, never findable outside the app.
- Never post on Mike's outside accounts (Facebook, Instagram, YouTube) without his OK on text and place.
- Hard posts (relapse, loss, crisis) get no house drive-by comments.

## How to talk to Mike
Short. Numbered bold labels, one item per line, a spacer between, one-line question at the end. Facts, no lectures.
Mockups before new looks. Bump the v3.xx pill and sw.js VERSION on every push. Say if something only works for him.

## Added 19 Dec 2026 (Mike: "fix it and make it fixed and keep it fixed")
- A pasted YouTube link always plays in the post (a link turns any card background off). Facebook reels play on Samsung phones too.
- Tape Traders: 3-5 tape posts a day in the group; 3 reshares a day to the Porch (cron house-tape-porch-share).
- AA crew: posts AA content on the Porch and in The Meeting After the Meeting; their words-only posts show in the note slots; they comment.
- Every refresh shows a different mix; what was on the first screen last time drops back.
- Your own post from the last day stays near the top of your own feed.
- Computer: Home button + logo refresh the feed; the share box is first; book ad after the 3rd post; spins are story cards.
- Book ad shows its description on the phone.
- LOCKED IN 19 Dec 2026 (Mike: "whatever you just did, lock it in. This is the way"), v4.03:
  - The top of the feed changes on every refresh: no book ad, hello row or fixed Certified Misfit at the top.
  - Book ad after the 3rd post (phone and computer); new-member hello row somewhere between post 6 and 9.
  - Each refresh shuffles within tiers; last load's first screen drops back.
- Tape Traders reshares a tape to the Porch 3 times a day (10am, 2pm, 7pm New York).
- AA crew words-only Porch posts are cards, random across all 8 styles (porch_131 trigger porch_aa_card).
- Group reshares on the Porch show as the Porch-gold "A GROUP YOU MIGHT LIKE" card (mockup C1, 19 Dec 2026): group badge, name, faces, the share, "N more where that came from", gold Join group / Open button.
- SOBER RIOT posts go into its group; 1 reshare to the Porch every 2 days (cron house-riot-porch-share).
- Only SOBER RIOT and Tape Traders reshare to the Porch for now (Mike, 19 Dec 2026). The Meeting After the Meeting stays inside its group.

## PLANNED, NOT BUILT: the AA takeover (Mike, 20 Dec 2026) — build nothing until Mike says go
- "The new way": the Porch goes AA-heavy; the AA crew posts the most. Same feed algorithm, just more AA.
- Media first: build all of it before anything turns on.
  - Our own new AA reels (not Facebook shares).
  - More slogans: card posts (bold, handwriting, typewriter) and ChatGPT slogan memes (keeper style).
- Like a real meeting: recovery, lust, gambling. Honest and raw, never explicit, never selling the thing itself.
- Scratch the Itch (scratch-off card):
  - Free, no money, no buying scratches; looks like recovery, not a lottery ticket.
  - Prizes: a profile badge, or a slogan / Big Book quote (nobody walks away empty).
  - Scratches: 1 free a day, 1 for posting, extra on sober milestones (30, 60, 90 days, 1 year...).
  - Badge ideas: Keep Coming Back, Coffee Maker, Chair Stacker, Back Row Regular, Big Book Thumper, Sponsor Material, One Day at a Time.
- The takeover itself: Mike and Claude work it out together later.

## LOCKED IN 20 Dec 2026: the Porch spins reel rotation
- About 75% our own reels, about 25% Facebook reel reshares (Bill Wilson Tho, 12 Steps Crashers).
- Our own, ready now (files in ~/Videos/misfits-post/posted): 30 Big Book quote reels, 15 Shit My Sponsor Says, 9 Old-Timer in the Wild / Sober Firsts, 15 old spins, 9 Recovery Misfits promos (only ones that don't say beta or Oct 20).
- Left out: the 2 Stark Recovery videos (never on Recovery Misfits).
- New series to make (ChatGPT writes and draws, ElevenLabs voice, Claude assembles; Bob and Bill exactly as they are in the app):
  1. Until next meeting: Bob drops a hard truth on newcomers, cackles "Until next meeting!" and runs off, then the recoverymisfits.org logo. Mimic the villain-exit bit only, nothing pointing to He-Man/Skeletor.
  2. Tell me you're in recovery without telling me (rapid fire).
  3. More will be revealed (wait-for-it bit).
  4. Hits different sober (grounded, not goofy).
  5. How it started / How it's going.
  6. Silent stare ("When someone says 'I can drink normally now.'").
- Idea bank kept for later: Drake no/yes, change my mind, two buttons, expanding brain, this is fine, it's raw, oh no...anyway.

## 20 Dec 2026: Pass it on + Big Book reels come back
- PASS IT ON (v4.08): our own reels (porch_spins.passable = true: recoverymisfits, spiritualmisfit, realmrhyde, shitmysponsorsays, welcomematt, and Glen's Big Book reposts) get a glowing teal "Pass it on" button. It sends the reel in Messages with "Thought of you." first. Facebook reels never get it.
- Pass counts (porch_spin_pass_counts) show from 2 up. Padding: house accounts pass reels to OTHER HOUSE ACCOUNTS only (cron 'house-spin-pass', :37 hourly). Never to real members. Who passed to whom stays private.
- New reels of ours: set passable = true when they go up.
- BIG BOOK REELS RECYCLE: the 30 Big Book reels (first posted by @realmrhyde) go up again as FRESH posts under AA crew guy Glen R. (@glenr64), ONE A DAY at 8:14am (cron 'house-bigbook-repost', 21 Dec 2026 to about 19 Jan 2027). The spin moves to Glen with today's date; the old @realmrhyde post is hidden. Mike: no landslide of posts, the algorithm is working; more updates per day are coming later.
