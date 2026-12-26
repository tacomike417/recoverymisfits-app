-- PORCH STEP 156: the study card's "GO DEEPER" line (25 Dec 2026, Mike: something for people who want to go deeper)
-- Each study day can name what to read in the Big Book. The card shows it as "GO DEEPER: Read ...".
alter table public.porch_study add column if not exists read text;
