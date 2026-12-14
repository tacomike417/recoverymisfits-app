-- porch_99_spins_forever.sql (14 Dec 2026, Mike: "I don't want the spins to have any expiration date anymore")
-- ALREADY RUN on the live database by Claude on 14 Dec 2026. Kept here as the record.
--
-- Spins stay until their maker (or a moderator) deletes them. The pin is gone too: it only existed to keep a Spin
-- past 30 days. expires_at stays on the table, set to the year 9999, so the share cards (porch_spin_card,
-- porch_profile_card) and any older phone still running the old code keep showing every Spin.
alter table public.porch_spins alter column expires_at set default '9999-12-31 00:00:00+00';
update public.porch_spins set expires_at = '9999-12-31 00:00:00+00' where expires_at < '9999-12-31 00:00:00+00';
update public.porch_spins set pinned = false where pinned;
