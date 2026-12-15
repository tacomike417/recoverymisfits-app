/* porch_108 — TAPE TRADERS (v3.37, 14 Dec 2026). ALREADY APPLIED LIVE. This file is the record, not a step to run.

   Mike: a group where house accounts trade YouTube speaker talks ("like the Grateful Dead tape traders"),
   dated back to Oct 1 and carrying on for the next couple of months. 80% AA, 5% NA, the rest gentle
   spiritual (Alan Watts, Ram Dass, Jack Kornfield, Tara Brach). About 1 in 5 talks from his own
   Taco Mike 417 channel. Nothing anti-program, nothing negative.

   What went in:
   - 37 house accounts (ChatGPT zips, duplicates and gap-tooth faces taken out, pun handles renamed),
     made with porch_house_make, source 'tape traders (Dec 2026)', join dates spread Oct 1 to Nov 26.
     Pictures in assets/house/<handle>/.
   - The Tape Traders group (slug tape-traders), keeper oldtapetom, co-keeper dannyc, opened Oct 1.
   - house_tape_videos: the talks (cat mike / aa / na / sp). Add more rows any time; new plans pick them up.
   - house_tape_lines: what people say in posts and comments (kinds post, post_na, post_sp, cmt, cmt_s,
     cmt_sp, reply; {s} = the speaker).
   - house_tape_plan: every post, comment and like with its own time, Oct 1 2026 to Mar 15 2027.
     house_tape_plan_range(from, to) plans more days. house_tape_tick() puts up whatever is due.
   - cron job 'house-tape-traders' runs house_tape_tick() every 10 minutes.

   Handy:
     -- how much is left
     select kind, count(*) filter (where done_at is null) waiting, max(due_at) from house_tape_plan group by 1;
     -- plan another month (after Mar 15)
     select house_tape_plan_range('2027-03-16', '2027-04-15');
     -- stop it
     select cron.unschedule('house-tape-traders');
*/

create table if not exists house_tape_videos (id text primary key, cat text not null, title text not null, speaker text default '', added_at timestamptz default now());
create table if not exists house_tape_lines (id serial primary key, kind text not null, body text not null);
create table if not exists house_tape_plan (
  id bigserial primary key, post_key int not null, kind text not null, user_id uuid not null,
  due_at timestamptz not null, video_id text, body text, post_id uuid, done_at timestamptz);
create sequence if not exists house_tape_post_key;
-- functions house_tape_member, house_tape_plan_range, house_tape_tick: see migration "house_tape_traders" in Supabase.
-- select cron.schedule('house-tape-traders', '*/10 * * * *', $$ select public.house_tape_tick(); $$);
