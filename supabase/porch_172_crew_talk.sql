-- porch_172 (1 Jan 2027): the crew talks all day (Mike: "they all need to participate in the big book study first of all,
-- then throughout the day comment on each others stuff, razz each other ...").
-- 1) fos_tick: a queue row whose ref_parent is 'study:YYYY-MM-DD' lands on that day's study post. Nothing else changes
--    (the on/off switch check is untouched).
-- 2) The 596 comments and replies themselves live in fellowship/crew-jan/comments-jan.json (written in talk_study.py and
--    talk_cross.py) and are loaded by the crew-talk-load function. Already run live.
create or replace function public.fos_tick(force boolean default false)
 returns integer language plpgsql security definer set search_path to 'public'
as $function$
declare r record; n int := 0; uid uuid; par uuid; par_post uuid; newid uuid; sid uuid;
begin
  if not force and not coalesce((select live from fos_switch where id = 1), false) then return 0; end if;
  update fos_queue set status = 'missed' where status = 'waiting' and due < now() - interval '2 days';
  for r in select * from fos_queue where status = 'waiting' and due <= now() order by due, id limit 300 loop
    select user_id into uid from porch_members where handle = r.handle;
    if uid is null then update fos_queue set status = 'held', note = coalesce(note,'') || ' [no such handle]' where id = r.id; continue; end if;
    par := null; par_post := null;
    if r.ref_parent is not null then
      if r.ref_parent like 'study:%' then      -- porch_172: a comment on that day's Big Book study post
        select id into par from porch_posts where need = 'study'
          and (created_at at time zone 'America/New_York')::date = substring(r.ref_parent from 7)::date order by created_at desc limit 1;
      else
        select made_id into par from fos_queue where ref = r.ref_parent and status = 'done';
      end if;
      if par is null then continue; end if;
    end if;
    if r.kind = 'post' then
      insert into porch_posts (id, user_id, need, body, photo_paths, card_style, created_at)
      values (gen_random_uuid(), uid, coalesce(r.need,'talk'), r.body, r.photo_paths, r.card_style, now()) returning id into newid;
    elsif r.kind = 'spin' then
      if r.video_guid is null or r.resolutions is null then continue; end if;  -- video not ready yet, try next tick
      insert into porch_posts (id, user_id, need, body, created_at)
      values (gen_random_uuid(), uid, 'moment', r.body, now()) returning id into newid;
      update porch_posts set card_style = null where id = newid and card_style is not null;
      insert into porch_spins (id, user_id, post_id, video_guid, caption, muted, status, length_s, width, height, resolutions, created_at, expires_at)
      values (gen_random_uuid(), uid, newid, r.video_guid, r.body, false, 'ready', r.length_s, 1080, 1920, r.resolutions, now(), '9999-12-31T00:00:00Z')
      returning id into sid;
    elsif r.kind = 'comment' then
      insert into porch_comments (id, post_id, user_id, body, created_at)
      values (gen_random_uuid(), par, uid, r.body, now()) returning id into newid;
    elsif r.kind = 'reply' then
      select post_id into par_post from porch_comments where id = par;
      insert into porch_comments (id, post_id, user_id, body, parent_id, created_at)
      values (gen_random_uuid(), par_post, uid, r.body, par, now()) returning id into newid;
    elsif r.kind = 'react' then
      insert into porch_reactions (post_id, user_id, kind, created_at) values (par, uid, coalesce(r.rkind,'proud'), now()) on conflict do nothing;
      newid := par;
    elsif r.kind = 'cheart' then
      insert into porch_comment_hearts (comment_id, user_id, created_at) values (par, uid, now()) on conflict do nothing;
      newid := par;
    end if;
    update fos_queue set status = 'done', done_at = now(), made_id = newid where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $function$;
