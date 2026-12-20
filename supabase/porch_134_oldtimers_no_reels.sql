-- porch_134_oldtimers_no_reels.sql (19 Dec 2026, Porch Manager)
-- ALREADY RUN on the live database. Kept here as the record.
-- Rulebook: "Old-timers don't share reels." Five Facebook reel Spins had gone up under old-timers
-- (professerpaul164, sandyrise, bigbookdanny, chucksmith, mark_j). None had comments. Each one moves to a
-- regular house account that hasn't shared a reel in 4+ days.
with mv(old_h, new_h, spin_id) as (values
  ('professerpaul164', 'buckeyebill',    'aa7f27c4-93d2-497d-bfc1-22b5f668aa4b'::uuid),
  ('sandyrise',        'muddybuddy',     'c9fc16d1-702d-4bb7-b158-6ffa5a613d90'::uuid),
  ('bigbookdanny',     'respawn92',      '0c354593-548b-4adf-8e1d-e805d1b5c7cb'::uuid),
  ('chucksmith',       'tabbytime',      '9cede151-588b-4d56-84fa-ef15fdc2d6e8'::uuid),
  ('mark_j',           'creeksidepause', '901fe662-adb4-45a9-be1a-913c99a0d9e1'::uuid)),
m as (select mv.spin_id, s.post_id, n.user_id new_uid from mv
      join porch_spins s on s.id = mv.spin_id
      join porch_members o on o.user_id = s.user_id and o.handle = mv.old_h
      join porch_members n on n.handle = mv.new_h),
up as (update porch_posts p set user_id = m.new_uid from m where p.id = m.post_id returning p.id)
update porch_spins s set user_id = m.new_uid from m where s.id = m.spin_id;
