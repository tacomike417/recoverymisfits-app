-- porch_159: the study goes live (27 Dec 2026, Mike: "make it live, it's not like anyone knows what's going on").
-- Jaywalker posts each day's study post by himself at 5:00 AM New York time, starting Jan 1 2027.
-- Mike: "don't put it on the front page yet" -> study posts (need = 'study') stay OFF the Porch feeds.
--   They live on @jaywalker's profile, which is the study page (assets/jaywalker-profile.js).
--   To put them on the front page later: drop the 'study' filter in porch_feed_plan + feed/porch.html.

-- 1. a post can be a study post
alter table porch_posts drop constraint if exists porch_posts_need_check;
alter table porch_posts add constraint porch_posts_need_check
  check (need = any (array['talk','experience','strength','hope','question','win','hard','moment','reflect','study']));

-- 2. the rest of the card's fields
alter table porch_study add column if not exists media text;    -- /assets/study/2027-01/d08.jpg or .mp4
alter table porch_study add column if not exists who text;      -- whose little face sits by the quote (wildbill, silky)
alter table porch_study add column if not exists search jsonb;  -- Day 11's Google-search list {q, items[]}

-- 3. the plan: every approved day waits here until its morning. Not readable by anybody (no peeking ahead).
create table if not exists porch_study_plan (
  day  date primary key,
  data jsonb not null,           -- one day from assets/study/YYYY-MM/days.json
  posted_id uuid,
  loaded_at timestamptz default now()
);
alter table porch_study_plan enable row level security;
revoke all on porch_study_plan from anon, authenticated;

-- 4. the calendar for the lock strip: dates only, never what's on them
create or replace function porch_study_calendar() returns table(day date, day_no int, step int)
language sql stable security definer set search_path = public as $$
  select p.day, (p.data->>'day_no')::int, (p.data->>'step')::int from porch_study_plan p order by p.day;
$$;
grant execute on function porch_study_calendar() to anon, authenticated;

-- 5. the days I talked about (commented on that day's study post). Only ever my own.
create or replace function porch_study_my_talks() returns setof date
language sql stable security definer set search_path = public as $$
  select distinct s.day from porch_study s join porch_comments c on c.post_id = s.post_id
  where c.user_id = auth.uid() order by 1;
$$;
grant execute on function porch_study_my_talks() to authenticated;

-- 6. the morning post. Runs every 10 minutes; posts any day whose 5:00 AM (New York) has come and that isn't up yet.
create or replace function porch_study_tick() returns int
language plpgsql security definer set search_path = public as $$
declare r record; jw uuid; pid uuid; n int := 0; d jsonb;
begin
  select user_id into jw from porch_members where handle = 'jaywalker';
  if jw is null then return 0; end if;
  for r in select * from porch_study_plan
           where posted_id is null
             and (day::timestamp + interval '5 hours') at time zone 'America/New_York' <= now()
             and not exists (select 1 from porch_study s where s.day = porch_study_plan.day)
           order by day loop
    d := r.data;
    insert into porch_posts (id, user_id, need, body, photo_paths, created_at)
    values (gen_random_uuid(), jw, 'study', coalesce(nullif(d->>'opener',''), d->>'headline', 'Today''s study'), '{}',
            greatest(now() - interval '1 minute', (r.day::timestamp + interval '5 hours') at time zone 'America/New_York'))
    returning id into pid;
    insert into porch_study (post_id, day, day_no, step, pages, quote, quote_ref, takeaway, ask, headline, opener, kind, read, media, who, search, media_thumb)
    values (pid, r.day, (d->>'day_no')::int, (d->>'step')::int, d->>'pages', d->>'quote', d->>'quote_ref', d->>'takeaway', d->>'ask',
            d->>'headline', d->>'opener', d->>'kind', d->>'read', d->>'media', d->>'who', d->'search',
            case when d->>'media' ~ '\.mp4$' then regexp_replace(d->>'media', '\.mp4$', '-cover.jpg') else d->>'media' end);
    update porch_study_plan set posted_id = pid where day = r.day;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function porch_study_tick() from public, anon, authenticated;

select cron.unschedule('study-tick') where exists (select 1 from cron.job where jobname = 'study-tick');
select cron.schedule('study-tick', '*/10 * * * *', $job$ select public.porch_study_tick(); $job$);

-- 7. keep study posts off the Everyone feed (front page) for now
-- (porch_feed_plan is replaced in the same statement run; see the CREATE OR REPLACE below)
CREATE OR REPLACE FUNCTION public.porch_feed_plan()
 RETURNS TABLE(id uuid, user_id uuid, created_at timestamp with time zone, cat text, rc integer, ph boolean)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with k as (select * from porch_feed_kinds()),
  motd as (select m.id from porch_posts m where m.body = 'Meme of the Day' and m.group_id is null order by m.created_at desc limit 1),
  p as (
    select p.id, p.user_id, p.created_at, p.need, p.body, p.card_style, p.reshare_of, p.link_preview,
           coalesce(cardinality(p.photo_paths), 0) > 0 as has_photo, k.kind,
           exists (select 1 from porch_spins s where s.post_id = p.id and s.status = 'ready') as is_spin,
           exists (select 1 from porch_vote_posts v where v.post_id = p.id) as is_vote
    from porch_posts p left join k on k.user_id = p.user_id
    where p.group_id is null and p.created_at > now() - interval '21 days'
      and coalesce(p.need, '') not in ('reflect', 'study') and coalesce(k.kind, '') <> 'off'
  )
  select p.id, p.user_id, p.created_at,
    case
      when p.is_spin then 'spin'
      when p.id in (select id from motd) then 'motd'
      when p.is_vote or p.kind = 'confess' then 'note'
      when p.kind is null then
        case
          when p.created_at > now() - interval '7 days'
               and exists (select 1 from porch_members m where m.user_id = p.user_id and m.created_at > now() - interval '14 days')
               and not exists (select 1 from porch_posts o where o.user_id = p.user_id and o.group_id is null and o.created_at < p.created_at) then 'intro'
          when p.body ~* '(struggl|relaps|craving|want(ing)? to (drink|use)|hard (night|day|time)|need help|rough (night|day)|can.?t do this|about to (drink|use))' then 'help'
          when p.link_preview is not null and not p.has_photo then 'link'
          else 'real'
        end
      when p.kind = 'ad' then 'ad'
      when p.kind = 'cert' and not p.has_photo then 'note'
      when p.kind = 'cert' then 'cert'
      when p.kind = 'tape' and p.reshare_of is not null then 'tape'
      when p.card_style is not null and not p.has_photo then 'note'
      when p.kind = 'brand' then 'meme'
      when p.link_preview is not null and not p.has_photo then 'link'
      else 'people'
    end,
    (select count(*)::int from porch_comments c where c.post_id = p.id and c.user_id <> p.user_id
        and not exists (select 1 from k k2 where k2.user_id = c.user_id)),
    p.has_photo
  from p
  where p.need is distinct from 'moment' or p.is_spin
  order by p.created_at desc
  limit 700;
$function$;

select 'porch_159 done: study plan + 5am Jaywalker post + kept off the front page' as status;
