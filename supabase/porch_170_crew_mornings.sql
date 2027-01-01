-- porch_170 (1 Jan 2027): crew timing, per Mike.
--   Posts all go up in the morning (7:30 to 11:45 AM Eastern). Wild Bill's Spin stays around 7.
--   Likes land within minutes of the post they are on.
--   Comments roll in through the day (10 AM to 8:30 PM), never before their post.
-- Only rows still waiting are touched. Safe to run again.

-- 1) posts: spread across the morning, same order as before
with d as (
  select id, ref, (due at time zone 'America/New_York')::date as day,
         row_number() over (partition by (due at time zone 'America/New_York')::date order by due) as i,
         count(*)     over (partition by (due at time zone 'America/New_York')::date) as n
  from fos_queue where chapter = 'jan27' and kind = 'post' and status = 'waiting'
)
update fos_queue q
   set due = ((d.day + time '07:30') + (((d.i - 0.5) / d.n * 255)::int + (abs(hashtext(d.ref)) % 11) - 5) * interval '1 minute') at time zone 'America/New_York'
  from d where q.id = d.id;

-- 2) likes: 1 to 20 minutes after the post (or from right now, if the post is already up)
with k as (
  select q.id, q.ref, p.due as pdue,
         row_number() over (partition by q.ref_parent order by q.due) as k
  from fos_queue q join fos_queue p on p.ref = q.ref_parent
  where q.chapter = 'jan27' and q.kind = 'react' and q.status = 'waiting'
)
update fos_queue q
   set due = greatest(k.pdue, now()) + (1 + 3 * (k.k - 1) + (abs(hashtext(k.ref)) % 3)) * interval '1 minute'
  from k where q.id = k.id;

-- 3) comments: evenly through the day, never before the post
with c as (
  select q.id, p.due as pdue, (q.due at time zone 'America/New_York')::date as day,
         row_number() over (partition by (q.due at time zone 'America/New_York')::date order by hashtext(q.ref)) as j,
         count(*)     over (partition by (q.due at time zone 'America/New_York')::date) as m
  from fos_queue q join fos_queue p on p.ref = q.ref_parent
  where q.chapter = 'jan27' and q.kind = 'comment' and q.status = 'waiting'
)
update fos_queue q
   set due = greatest(((c.day + time '10:00') + ((c.j - 0.5) / c.m * 630)::int * interval '1 minute') at time zone 'America/New_York',
                      c.pdue + interval '12 minutes', now() + interval '10 minutes')
  from c where q.id = c.id;
