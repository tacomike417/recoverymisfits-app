-- porch_162_jc_parts.sql (27 Dec 2026, Mike approved): JOE & CHARLIE'S BIG BOOK STUDY, one Spin a day at 8 AM ET.
--
-- porch_jc_parts     one row per part, in Big Book order (part_no keeps counting across months).
--                    A row is loaded with its Bunny video (video_guid, already uploaded and encoded) ahead of time.
--                    Nothing about it is public until porch_jc_tick() makes the Spin + Porch post on its day at 8 AM ET.
-- porch_jc_progress  each signed-in viewer's last part and how far into it (seconds), for "Pick up where you left off".
-- porch_jc_tick()    runs from the study-tick cron (every 10 min). Same pattern as porch_study_tick (Jaywalker, 5 AM).
-- porch_jc_next()    the next part's number and day only (for the "Part N · Jan X, 8 AM" card), nothing else leaks.
-- porch_jc_save(part, pos) / porch_jc_me()   remember / read my spot.

create table if not exists public.porch_jc_parts (
  part_no     int primary key,
  step        int not null,
  day         date not null unique,
  talk_title  text not null,          -- shown on the card and the player label, e.g. "There Is a Solution"
  tape_no     int,                    -- the Joe & Charlie talk number (joeandcharlie10.mp3 = 10)
  bb_page     text,                   -- "17" or null when we weren't sure
  clip_start  real,
  clip_end    real,
  caption     text not null,
  video_guid  text,                   -- Bunny Stream guid (null = not uploaded yet: the tick skips it)
  length_s    real,
  resolutions text,
  spin_id     uuid references public.porch_spins(id) on delete set null,
  post_id     uuid,
  posted_at   timestamptz,
  loaded_at   timestamptz not null default now()
);
alter table public.porch_jc_parts enable row level security;
drop policy if exists jc_parts_posted on public.porch_jc_parts;
create policy jc_parts_posted on public.porch_jc_parts for select using (posted_at is not null);
grant select on public.porch_jc_parts to anon, authenticated;

create table if not exists public.porch_jc_progress (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  part_no    int not null,
  pos_s      real not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.porch_jc_progress enable row level security;
drop policy if exists jc_progress_mine on public.porch_jc_progress;
create policy jc_progress_mine on public.porch_jc_progress for select using (user_id = auth.uid());
grant select on public.porch_jc_progress to authenticated;

create or replace function public.porch_jc_tick() returns int
language plpgsql security definer set search_path = public as $$
declare r record; jc uuid; pid uuid; sid uuid; n int := 0; at timestamptz;
begin
  select user_id into jc from porch_members where handle = 'wwjcd';
  if jc is null then return 0; end if;
  for r in select * from porch_jc_parts
           where posted_at is null and video_guid is not null
             and (day::timestamp + interval '8 hours') at time zone 'America/New_York' <= now()
           order by part_no loop
    at := greatest(now() - interval '1 minute', (r.day::timestamp + interval '8 hours') at time zone 'America/New_York');
    insert into porch_posts (id, user_id, need, body, created_at)
    values (gen_random_uuid(), jc, 'moment', r.caption, at) returning id into pid;
    if pid is null then continue; end if;
    update porch_posts set card_style = null where id = pid and card_style is not null;   -- a Spin's post, never a card
    insert into porch_spins (id, user_id, post_id, video_guid, caption, muted, status, length_s, width, height, resolutions, created_at, expires_at)
    values (gen_random_uuid(), jc, pid, r.video_guid, r.caption, false, 'ready', r.length_s, 1080, 1920, r.resolutions, at, '9999-12-31T00:00:00Z')
    returning id into sid;
    update porch_jc_parts set spin_id = sid, post_id = pid, posted_at = at where part_no = r.part_no;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.porch_jc_tick() from public, anon, authenticated;

create or replace function public.porch_jc_next() returns json
language sql stable security definer set search_path = public as $$
  -- the next part (number, day, step) and how many parts each step has in all ("3 of 31 out"); no titles, captions or videos
  select json_build_object(
    'next', (select json_build_object('part_no', part_no, 'day', day, 'step', step)
             from porch_jc_parts where posted_at is null order by part_no limit 1),
    'steps', (select json_object_agg(step, n) from (select step, count(*) n from porch_jc_parts group by step) x))
$$;
grant execute on function public.porch_jc_next() to anon, authenticated;

create or replace function public.porch_jc_save(p_part int, p_pos real) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if not exists (select 1 from porch_jc_parts where part_no = p_part and posted_at is not null) then return; end if;
  insert into porch_jc_progress (user_id, part_no, pos_s, updated_at)
  values (auth.uid(), p_part, greatest(0, least(coalesce(p_pos, 0), 600)), now())
  on conflict (user_id) do update set part_no = excluded.part_no, pos_s = excluded.pos_s, updated_at = now();
end $$;
grant execute on function public.porch_jc_save(int, real) to authenticated;

create or replace function public.porch_jc_me() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('part_no', part_no, 'pos_s', pos_s) from porch_jc_progress where user_id = auth.uid()
$$;
grant execute on function public.porch_jc_me() to authenticated;

-- the study-tick cron runs both: Jaywalker at 5 AM, Joe & Charlie at 8 AM
select cron.alter_job((select jobid from cron.job where jobname = 'study-tick'),
  command := ' select public.porch_study_tick(); select public.porch_jc_tick(); ');
