-- porch_96_fb_spins.sql (13 Dec 2026, Mike: share a Facebook reel straight into Sober Spins)
-- ALREADY RUN on the live database by Claude on 13 Dec 2026. Kept here as the record.
--
-- A Spin can now be a Facebook reel. Those Spins have no video of ours:
--   fb_id      the reel's number (facebook.com/reel/<fb_id>); Facebook's own player plays it
--   thumb_url  a copy of the reel's picture kept in our storage (bucket porch, spinthumb/<spin id>.jpg)
-- video_guid stays filled ("fb-<spin id>") so nothing that expects one breaks.
--
-- The two public pages (/s/<id> and /u/<handle>) play our own videos, so:
--   porch_spin_card     a Facebook reel Spin answers "members only" (the page offers the door into the Porch)
--   porch_profile_card  a Facebook reel Spin is left off the public profile's Spins grid
alter table public.porch_spins add column if not exists fb_id text;
alter table public.porch_spins add column if not exists thumb_url text;
create index if not exists porch_spins_fb_idx on public.porch_spins (user_id, fb_id) where fb_id is not null;

create or replace function public.porch_spin_card(p_id uuid)
 returns json
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare s porch_spins; m porch_members;
begin
  select * into s from porch_spins where id = p_id;
  if s.id is null or s.status <> 'ready' or not (s.pinned or s.expires_at > now())
     or exists (select 1 from porch_posts p where p.id = s.post_id and p.hidden_at is not null) then
    return null;
  end if;
  select * into m from porch_members where user_id = s.user_id;
  if m.frozen_at is not null then return null; end if;
  if m.away_at is not null then return json_build_object('locked', true); end if;      -- on a break: same as Members only
  if coalesce(m.visibility, 'members') <> 'public' then return json_build_object('locked', true); end if;
  if s.fb_id is not null then return json_build_object('locked', true); end if;         -- a Facebook reel: plays in the Porch only
  return json_build_object(
    'id', s.id, 'video_guid', s.video_guid, 'caption', s.caption, 'muted', s.muted,
    'width', s.width, 'height', s.height, 'length_s', s.length_s,
    'resolutions', s.resolutions, 'music', s.music, 'handle', m.handle,
    'respins', (select count(*) from porch_respins r where r.spin_id = s.id));
end $function$;

create or replace function public.porch_profile_card(p_handle text)
 returns json
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare m porch_members;
begin
  select * into m from porch_members where handle = lower(p_handle) and frozen_at is null and away_at is null;
  if m.user_id is null or m.visibility <> 'public' then return json_build_object('locked', true); end if;
  return json_build_object(
    'handle', m.handle, 'real_name', m.real_name, 'created_at', m.created_at,
    'bio', m.bio, 'avatar_path', m.avatar_path, 'cover_path', m.cover_path,
    'song', (select k.song from porch_more k where k.user_id = m.user_id),
    'spins', coalesce((select json_agg(x) from (
       select s.id, s.video_guid from porch_spins s
       where s.user_id = m.user_id and s.status = 'ready' and (s.pinned or s.expires_at > now())
         and s.fb_id is null
         and not exists (select 1 from porch_posts p where p.id = s.post_id and p.hidden_at is not null)
       order by s.pinned desc, s.created_at desc limit 9) x), '[]'::json));
end $function$;
