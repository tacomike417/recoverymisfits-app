-- porch_135 (20 Dec 2026, Porch Manager): memes were thin (about 1 a day, nothing queued until 23 Dec), so week-old
-- memes kept repeating in the two meme slots each round. Pulled 7 Mike-approved picture memes forward, one a day.
update porch_house_queue q set post_at = (v.at::timestamp at time zone 'America/New_York')
from (values (70,'2026-12-20 15:20'),(321,'2026-12-21 13:40'),(76,'2026-12-22 16:10'),(82,'2026-12-23 19:30'),
             (261,'2026-12-25 14:05'),(251,'2026-12-26 17:45'),(330,'2026-12-27 13:15')) v(id, at)
where q.id = v.id and q.status = 'waiting' and q.kind = 'meme';
