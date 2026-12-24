-- porch_143_xmas_sober_sisters.sql  (24 Dec 2026, Mike)
-- Jade's "Where are my sober sisters at this Christmas?" post: the girls answer with their
-- Christmas selfies through the day, house accounts leave short comments, and house-account
-- likes come in every hour. Jade hearts each selfie comment a little after it lands.
-- Runs itself every 5 minutes and switches itself off when everything is done (about 10 PM).
-- Paste the whole thing in the Supabase SQL editor and press Run once.

create table if not exists porch_xmas_drip (
  id bigserial primary key, kind text not null, post_id uuid, user_id uuid not null, body text, rkind text,
  ref_id bigint, due timestamptz not null, done_at timestamptz, made_id uuid);

create or replace function porch_xmas_drip_tick() returns int language plpgsql security definer set search_path=public as $$
declare r record; n int := 0; cid uuid; pid uuid;
begin
  -- Jade's post id (it comes from the house queue)
  select post_id into pid from porch_house_queue where handle = 'jadeafterdark' and note like 'Christmas Eve sober sisters%' and post_id is not null limit 1;
  if pid is null then return 0; end if;
  for r in select * from porch_xmas_drip where done_at is null and due <= now() order by due, id limit 200 loop
    if r.kind = 'comment' then
      insert into porch_comments(id, post_id, user_id, body, created_at) values (gen_random_uuid(), pid, r.user_id, r.body, now()) returning id into cid;
      update porch_xmas_drip set done_at = now(), made_id = cid, post_id = pid where id = r.id;
    elsif r.kind = 'react' then
      insert into porch_reactions(post_id, user_id, kind, created_at) values (pid, r.user_id, coalesce(r.rkind, 'proud'), now()) on conflict do nothing;
      update porch_xmas_drip set done_at = now(), post_id = pid where id = r.id;
    elsif r.kind = 'cheart' then
      select made_id into cid from porch_xmas_drip where id = r.ref_id;
      if cid is null then continue; end if;
      insert into porch_comment_hearts(comment_id, user_id, created_at) values (cid, r.user_id, now()) on conflict do nothing;
      update porch_xmas_drip set done_at = now() where id = r.id;
    end if;
    n := n + 1;
  end loop;
  if not exists (select 1 from porch_xmas_drip where done_at is null) then
    perform cron.unschedule('xmas-sober-sisters');
  end if;
  return n;
end $$;

-- start fresh if this was pasted twice
delete from porch_xmas_drip where done_at is null;

-- 1. THE GIRLS' SELFIE COMMENTS, spread from 7:20 AM to 8:40 PM Eastern
with girls(ord, handle, body) as (values
  (1,  'soberwithattitude', $t$Burnt the cookies but showed up sober 😜🎄 here I am!$t$),
  (2,  'tashasaysso',       $t$Excuse me, did somebody call for main character energy? 💅🎅$t$),
  (3,  'coffeinstead',      $t$Peppermint coffee and a clear head. Merry Christmas sisters ☕🎄$t$),
  (4,  'onedaywithrae',     $t$Right here sis 🎄✨$t$),
  (5,  'soberwithchelsea',  $t$Reporting for duty from the car 🦌❤️$t$),
  (6,  'betha53',           $t$Wrapping presents at the last minute like always 🎁😂$t$),
  (7,  'roryafterhours',    $t$frozen but present ❄️ little wins$t$),
  (8,  'sandyrise',         $t$Cocoa, PJs and I'll remember every minute of it. Best Christmas Eve ever ☕🎄$t$),
  (9,  'stillheresober',    $t$Still here and loving it 🎄❤️$t$),
  (10, 'frontrowdarlene',   $t$Fine. Here. Merry Christmas. 🎅$t$),
  (11, 'dryandthriving',    $t$Party ready, mocktail in hand 💃✨$t$)
)
insert into porch_xmas_drip(kind, user_id, body, due)
select 'comment', m.user_id,
       g.body || E'\n[pic:/assets/house/' || g.handle || '/posts/xmas26.webp]',
       (timestamp '2026-12-24 07:20' + (g.ord - 1) * interval '80 minutes' + (random() * 25) * interval '1 minute') at time zone 'America/New_York'
from girls g join porch_members m on m.handle = g.handle;

-- 2. JADE HEARTS EACH SELFIE COMMENT 10 to 45 minutes after it lands
insert into porch_xmas_drip(kind, user_id, ref_id, due)
select 'cheart', (select user_id from porch_members where handle = 'jadeafterdark'), d.id,
       d.due + (10 + random() * 35) * interval '1 minute'
from porch_xmas_drip d where d.kind = 'comment' and d.done_at is null and d.body like '%[pic:%';

-- 3. SHORT COMMENTS FROM OTHER HOUSE ACCOUNTS (about 22), 7 AM to 9:30 PM
with lines(i, body) as (select row_number() over (), b from unnest(array[
  $t$🔥🔥🔥$t$, $t$Merry Christmas ladies 🎄$t$, $t$Look at y'all!! ❤️$t$, $t$Sober sisters glowing 🎄✨$t$, $t$😍😍$t$,
  $t$This thread is everything 🙌$t$, $t$Merry Christmas Jade 🎅$t$, $t$Best Christmas Eve post on here 🎄$t$, $t$❤️🎄❤️$t$,
  $t$Y'all look happy and that's the whole point 💛$t$, $t$Clear heads and Santa hats 🎅😂$t$, $t$Love this crew 🫶$t$,
  $t$🎄🎄🎄$t$, $t$Merry Christmas everybody 💛$t$, $t$The cookies though 😂$t$, $t$Sober Christmas hits different ✨$t$,
  $t$👏👏👏$t$, $t$Saving this one 🎄$t$, $t$Proud of every one of you ❤️$t$, $t$Darlene 😂😂$t$, $t$Glowing! 🌟$t$, $t$Merry Christmas misfits 🎄$t$
]) as b),
who as (
  select m.user_id, row_number() over (order by random()) i
  from house_accounts h join porch_members m on m.handle = h.handle
  where h.branded = false and m.frozen_at is null
    and h.handle not in ('jadeafterdark','brittnotbritney','queenkayleigh','soberwithattitude','tashasaysso','coffeinstead','onedaywithrae',
                         'soberwithchelsea','betha53','roryafterhours','sandyrise','stillheresober','frontrowdarlene','dryandthriving','trishm51')
)
insert into porch_xmas_drip(kind, user_id, body, due)
select 'comment', w.user_id, l.body,
       (timestamp '2026-12-24 07:00' + (random() * 870) * interval '1 minute') at time zone 'America/New_York'
from lines l join who w on w.i = l.i;

-- 4. LIKES FROM HOUSE ACCOUNTS, a few every hour from 6:50 AM to 10 PM
insert into porch_xmas_drip(kind, user_id, rkind, due)
select 'react', m.user_id, 'proud',
       (timestamp '2026-12-24 06:50' + (random() * 910) * interval '1 minute') at time zone 'America/New_York'
from house_accounts h join porch_members m on m.handle = h.handle
where m.frozen_at is null and h.handle <> 'jadeafterdark';
insert into porch_xmas_drip(kind, user_id, rkind, due)
select 'react', m.user_id, 'proud',
       (timestamp '2026-12-24 06:50' + (random() * 910) * interval '1 minute') at time zone 'America/New_York'
from porch_members m where m.handle in ('brittnotbritney','queenkayleigh');

-- 5. RUN IT EVERY 5 MINUTES (it switches itself off when done)
select cron.schedule('xmas-sober-sisters', '*/5 * * * *', 'select porch_xmas_drip_tick()');

-- what you should see: one row with the counts
select count(*) filter (where kind = 'comment' and body like '%[pic:%') selfie_comments,
       count(*) filter (where kind = 'comment' and body not like '%[pic:%') short_comments,
       count(*) filter (where kind = 'cheart') jade_hearts,
       count(*) filter (where kind = 'react') likes
from porch_xmas_drip where done_at is null;
