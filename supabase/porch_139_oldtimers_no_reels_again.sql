-- porch_139 (20 Dec 2026 7:46pm run, Porch Manager). ALREADY RUN on the live database. Kept as the record.
-- Rulebook: "Old-timers don't share reels." The 20 Dec morning Facebook-reel share put 4 reels under old-timers
-- again (same as porch_134). Each moves to a regular house account with no reel since 15 Dec.
with mv(old_h, new_h, spin_id) as (values
  ('professerpaul164', 'frankp84',  '8ef7e108-e1f7-481e-9c7b-71d809f41339'::uuid),
  ('chucksmith',       'ellenm61',  'c5273c8e-4275-447e-90fb-fcb488484a0f'::uuid),
  ('sandyrise',        'redandrust','eeeb82af-b145-4cfb-bc7a-38a2a248fd5e'::uuid),
  ('bigbookdanny',     'calvinr',   '7c2a5dc6-66ef-4971-9b22-ea51f25abe1e'::uuid)),
m as (select mv.spin_id, s.post_id, n.user_id new_uid from mv
      join porch_spins s on s.id = mv.spin_id
      join porch_members o on o.user_id = s.user_id and o.handle = mv.old_h
      join porch_members n on n.handle = mv.new_h),
up as (update porch_posts p set user_id = m.new_uid from m where p.id = m.post_id returning p.id)
update porch_spins s set user_id = m.new_uid from m where s.id = m.spin_id;
