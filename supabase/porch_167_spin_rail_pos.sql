-- v4.88 (31 Dec 2026, Mike): the Spins strip on the Porch can be hand-picked.
-- Any ready Spin with a rail_pos makes the strip show only those, lowest number first.
-- To change the strip: update porch_spins set rail_pos = <n or null> where id = '<spin id>';
alter table porch_spins add column if not exists rail_pos int;
