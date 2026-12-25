-- porch_153: the /study page (25 Dec 2026, Mike approved the study page mockup + the typewriter card).
-- headline = the big typewriter line (the day's idea, never the step's wording)
-- opener   = Jaywalker's one-line opener under the card
-- card_img = a picture of the whole card (made by the content builder) for Facebook previews
alter table porch_study add column if not exists headline text;
alter table porch_study add column if not exists opener text;
alter table porch_study add column if not exists card_img text;

-- the days I read between two dates (for the gold days on the calendar). Only ever my own.
create or replace function porch_study_my_days(p_from date, p_to date) returns setof date
language sql stable security definer set search_path = public as $$
  select day from porch_study_reads where user_id = auth.uid() and day between p_from and p_to order by day;
$$;
grant execute on function porch_study_my_days(date, date) to authenticated;

-- v4.48 (Jaywalker's profile = the study): what kind of day it is, and a picture for its tile
alter table porch_study add column if not exists kind text;         -- card | meme | reel | video | squad | recap | picture
alter table porch_study add column if not exists media_thumb text;  -- picture for the tile (meme, or the video's cover frame)
