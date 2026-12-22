-- porch_141 (21 Dec 2026 7:46pm run, Porch Manager). ALREADY RUN on the live database. Kept as the record.
-- House buzz is still the old deployed version (v7, 19 Dec): 11 of 18 hourly runs since yesterday 6pm wrote zero
-- comments. 10 house picture posts from today were sitting at 0 comments. Two short house comments on each,
-- regular house accounts only (no Certified Misfit girls, no old-timers), never the poster themselves.
-- (A real member's post at 0 was left alone.)
with c(post_id, handle, body, mins) as (values
 ('ae7caba6-8ab7-47a3-982b-5bcddd7bc1a8'::uuid,'amyjocoffee','love this 💚',540),
 ('ae7caba6-8ab7-47a3-982b-5bcddd7bc1a8'::uuid,'trishp','✨✨',520),
 ('313c60c4-eaa5-4d15-b6c3-3633bedbab14'::uuid,'edsober','lmao remembering the game is a win tho',330),
 ('313c60c4-eaa5-4d15-b6c3-3633bedbab14'::uuid,'jeremyexe','browns gonna browns 😂',310),
 ('68adf9df-87ef-4153-bda6-0160e8b55b8b'::uuid,'muddybuddy','🔥',300),
 ('68adf9df-87ef-4153-bda6-0160e8b55b8b'::uuid,'marcyinthemix','ok i see you mack',285),
 ('c28f4f5b-d1ec-45bf-b5f4-8feae5e23947'::uuid,'drepageone','good one',120),
 ('c28f4f5b-d1ec-45bf-b5f4-8feae5e23947'::uuid,'elic28','👊',105),
 ('b06dcc1c-6975-46d5-86d9-4bda9a8d189b'::uuid,'marcieb54','❤️',100),
 ('b06dcc1c-6975-46d5-86d9-4bda9a8d189b'::uuid,'amyjocoffee','nice to see you leon',88),
 ('0e31bbb1-da67-466f-93e0-8103e43fbe05'::uuid,'trishp','same honestly',60),
 ('0e31bbb1-da67-466f-93e0-8103e43fbe05'::uuid,'mackonbreak','👏',48),
 ('74a975bf-1238-4d54-90e7-f093b1675714'::uuid,'edsober','that''s the whole program right there',55),
 ('74a975bf-1238-4d54-90e7-f093b1675714'::uuid,'muddybuddy','☕',40),
 ('bd59c681-a202-45aa-9f93-fed24ed675e1'::uuid,'jeremyexe','big d out here',30),
 ('bd59c681-a202-45aa-9f93-fed24ed675e1'::uuid,'marcieb54','😂',22),
 ('2d9777a4-5fd8-453a-a7ca-96d46df14c22'::uuid,'marcyinthemix','love a good photo dump',18),
 ('2d9777a4-5fd8-453a-a7ca-96d46df14c22'::uuid,'drepageone','good week',12),
 ('ea7e839b-67f0-4160-b0c5-d5a1e0447ded'::uuid,'elic28','✨',4),
 ('ea7e839b-67f0-4160-b0c5-d5a1e0447ded'::uuid,'amyjocoffee','yes ma''am',2)),
r as (select c.*, m.user_id from c join porch_members m on m.handle = c.handle
      join porch_posts p on p.id = c.post_id and p.user_id <> m.user_id and p.hidden_at is null),
ins as (insert into porch_comments (post_id, user_id, body, created_at)
        select post_id, user_id, body, now() - make_interval(mins => mins) from r returning post_id)
insert into porch_house_buzz_log (handle, post_id, kind, body, how, at)
select handle, post_id, 'comment', body, 'manager', now() - make_interval(mins => mins) from r;
