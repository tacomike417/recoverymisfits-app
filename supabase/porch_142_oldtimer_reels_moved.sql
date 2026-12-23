-- porch_142 (23 Dec 2026 7:46am run, Porch Manager). ALREADY RUN on the live database. Kept as the record.
-- Rulebook: "Old-timers don't share reels." The 5 Facebook reels from 20-21 Dec still sat under old-timers
-- (chucksmith, bigbookdanny, mark_j, sandyrise, professerpaul164). Moved each to a different regular house account
-- (chatgpt-zip house folks, not retired, not frozen, no Facebook reel in the last 4 days).
-- The guard trigger in porch_140 is still NOT installed (needs Mike's OK), so this can happen again.
with ot as (
  select s.id sid, s.post_id, row_number() over (order by s.created_at) rn
  from porch_spins s join porch_members m on m.user_id=s.user_id join house_accounts h on h.handle=m.handle
  where h.source like 'old timers%' and s.fb_id is not null),
reg as (
  select m.user_id, row_number() over (order by random()) rn
  from house_accounts h join porch_members m on m.handle=h.handle
  where h.source like 'chatgpt zip%' and m.frozen_at is null
    and not exists (select 1 from porch_house_retired r where r.handle=h.handle)
    and not exists (select 1 from porch_spins s where s.user_id=m.user_id and s.fb_id is not null and s.created_at > now()-interval '4 days')),
pairs as (select ot.*, reg.user_id from ot join reg using (rn)),
up1 as (update porch_posts p set user_id=pairs.user_id from pairs where p.id=pairs.post_id returning p.id)
update porch_spins s set user_id=pairs.user_id from pairs where s.id=pairs.sid returning s.id;
