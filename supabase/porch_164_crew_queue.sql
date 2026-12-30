-- porch_164 (30 Dec 2026): crew January posting.
-- 1) fos_queue can now hold Spins (Wild Bill's daily reels): video_guid / length_s / resolutions, loaded by the crew-load function.
-- 2) fos_tick still only runs while fos_switch.live = true (unchanged). That same switch also turns on the
--    AI reply bot (fos-reply). Turning it on is Mike's call.
alter table fos_queue add column if not exists video_guid text;
alter table fos_queue add column if not exists length_s numeric;
alter table fos_queue add column if not exists resolutions text;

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
      select made_id into par from fos_queue where ref = r.ref_parent and status = 'done';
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
