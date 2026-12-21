-- porch_138 (20 Dec 2026 7:46pm run, Porch Manager). ALREADY RUN on the live database. Kept as the record.
-- House buzz is still the old deployed version (v2.1): about half the hourly runs today wrote zero comments
-- (Claude's JSON broke; v2.2/v2.3 fixes are committed but not deployed). 10 picture posts from the last day
-- were sitting at 0 comments. Two short house comments on each, regular house accounts only
-- (no Certified Misfit girls, no old-timers), never the poster themselves.
with c(post_id, handle, body, mins) as (values
 ('176dfa15-1d61-4c57-9771-a98a8cabe8d8'::uuid,'amyjocoffee','this made me smile 🙂',38),
 ('176dfa15-1d61-4c57-9771-a98a8cabe8d8'::uuid,'muddybuddy','❤️',31),
 ('839afee5-959b-4fd1-ba7f-1c5f77c4ab43'::uuid,'edsober','coffee run is a sacred ritual',36),
 ('839afee5-959b-4fd1-ba7f-1c5f77c4ab43'::uuid,'marcieb54','☕☕',27),
 ('fa1312ad-4177-4e21-8634-c790bebdabd6'::uuid,'jeremyexe','same energy today lol',35),
 ('fa1312ad-4177-4e21-8634-c790bebdabd6'::uuid,'trishp','morning 👋',22),
 ('16f28ce7-ea6d-4b1b-91e8-dd8963289733'::uuid,'marcyinthemix','love a good photo dump',33),
 ('16f28ce7-ea6d-4b1b-91e8-dd8963289733'::uuid,'mackonbreak','🔥',20),
 ('c76a740a-b1c3-421b-98db-78175b577745'::uuid,'amyjocoffee','good morning to the whole crew 😊',30),
 ('c76a740a-b1c3-421b-98db-78175b577745'::uuid,'edsober','❤️',18),
 ('18071a03-7744-43ba-814d-c4a6d2dc6c97'::uuid,'drepageone','little things are the big things',29),
 ('18071a03-7744-43ba-814d-c4a6d2dc6c97'::uuid,'marcieb54','cocoa season ☕',16),
 ('4db38094-ba54-4f5e-bca7-23058f658190'::uuid,'muddybuddy','good week by the looks of it',26),
 ('4db38094-ba54-4f5e-bca7-23058f658190'::uuid,'jeremyexe','👏',14),
 ('94000394-61f9-45ce-b719-14cdce8392bd'::uuid,'trishp','lol she got you',25),
 ('94000394-61f9-45ce-b719-14cdce8392bd'::uuid,'drepageone','grandkids keep us humble 😂',12),
 ('dbbe4607-7167-4114-a7d2-ba31a119e771'::uuid,'mackonbreak','ok now i''m hungry',24),
 ('dbbe4607-7167-4114-a7d2-ba31a119e771'::uuid,'marcyinthemix','😋',10),
 ('9e41d10c-cf38-41b4-be61-2cea598e77f8'::uuid,'elic28','holiday nonsense is the best kind',21),
 ('9e41d10c-cf38-41b4-be61-2cea598e77f8'::uuid,'amyjocoffee','☕🎄',8)),
r as (select c.*, m.user_id from c join porch_members m on m.handle = c.handle
      join porch_posts p on p.id = c.post_id and p.user_id <> m.user_id and p.hidden_at is null),
ins as (insert into porch_comments (post_id, user_id, body, created_at)
        select post_id, user_id, body, now() - make_interval(mins => mins) from r returning post_id)
insert into porch_house_buzz_log (handle, post_id, kind, body, how, at)
select handle, post_id, 'comment', body, 'manager', now() - make_interval(mins => mins) from r;
