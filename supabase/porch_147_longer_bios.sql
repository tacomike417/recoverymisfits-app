-- porch_147_longer_bios.sql (24 Dec 2026, Mike: "adjust the site so the longer profiles fit in and put them in").
-- Bios can be up to 400 characters (was 160). Fellowship of the Spirit get their full bios:
-- tagline, blank line, the funny bio (saved in house_accounts.persona.long_bio), blank line, inspired-by line.
alter table porch_members drop constraint if exists porch_members_bio_check;
alter table porch_members add constraint porch_members_bio_check check (char_length(bio) <= 400);
update porch_members m
set bio = split_part(m.bio, E'\n', 1) || E'\n\n' || (h.persona->>'long_bio') || E'\n\n' || split_part(m.bio, E'\n', 2)
from house_accounts h
where h.handle = m.handle
  and m.handle in ('wildbill','doc','ebster','silky','iggy','aa3','wwjcd','godsquad','lois')
  and h.persona ? 'long_bio'
  and position(E'\n\n' in m.bio) = 0;
select handle, char_length(bio) as chars, bio from porch_members
where handle in ('wildbill','doc','ebster','silky','iggy','aa3','wwjcd','godsquad','lois') order by handle;
