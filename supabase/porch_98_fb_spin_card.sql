-- porch_98_fb_spin_card.sql (13 Dec 2026, Mike: sharing a Facebook reel Spin to Facebook showed only the Bill and Bob logo)
-- ALREADY RUN on the live database by Claude on 13 Dec 2026. Kept here as the record.
--
-- porch_spin_card(id) is the only thing the public Spin page (/s/<id>, functions/s/[id].js) can read.
-- porch_96 made every Facebook reel Spin answer "members only", so its Facebook preview was the plain logo.
-- Now, for a maker whose profile is Public, a Facebook reel Spin hands over: its picture, the reel's number,
-- the caption and the maker's name. A Members-only maker (or one on a break) still answers "members only".
-- Also new for every Spin: an @name of a Members-only member in the caption is swapped for "a friend",
-- the same rule as porch_post_card (porch_97).
create or replace function public.porch_spin_card(p_id uuid)
 returns json
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare s porch_spins; m porch_members; t porch_members; cap text; h text;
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
  -- an @name of somebody who is not Public becomes "a friend" (same rule as porch_post_card)
  cap := s.caption;
  if cap is not null then
    for h in select distinct (regexp_matches(cap, '@([A-Za-z0-9._-]{3,32})', 'g'))[1] loop
      select * into t from porch_members where handle = lower(regexp_replace(h, '[._-]+$', ''));
      if t.user_id is not null and (coalesce(t.visibility, 'members') <> 'public' or t.away_at is not null or t.frozen_at is not null) then
        cap := regexp_replace(cap, '@' || regexp_replace(h, '([.\-])', '\\\1', 'g') || '(?![A-Za-z0-9_])', 'a friend', 'g');
      end if;
    end loop;
  end if;
  -- a Facebook reel Spin: no video of ours. Its picture and the reel's number, for a Public maker only.
  if s.fb_id is not null then
    return json_build_object('id', s.id, 'fb', true, 'fb_id', s.fb_id, 'thumb_url', s.thumb_url, 'caption', cap, 'handle', m.handle);
  end if;
  return json_build_object(
    'id', s.id, 'video_guid', s.video_guid, 'caption', cap, 'muted', s.muted,
    'width', s.width, 'height', s.height, 'length_s', s.length_s,
    'resolutions', s.resolutions, 'music', s.music, 'handle', m.handle,
    'respins', (select count(*) from porch_respins r where r.spin_id = s.id));
end $function$;
