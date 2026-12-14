-- porch_97_post_card.sql (13 Dec 2026, Mike: sharing a post to Facebook only showed the plain Recovery Misfits card)
-- ALREADY RUN on the live database by Claude on 13 Dec 2026. Kept here as the record.
--
-- porch_post_card(id): the ONLY thing the public post page (/p/<id>, functions/p/[id].js) can read about a share.
-- It is what Facebook sees when somebody taps the Facebook pill. Mike's rules (13 Dec 2026):
--   * A Members-only author: nothing goes out. The page says "For members". (The Facebook pill is grayed out too.)
--   * A Public author: their name, their words, their first picture.
--   * Comments NEVER go out, from anybody. This function does not read them at all.
--   * A reshare: only the resharer's own words. The share underneath never goes out.
--   * Written on somebody's page: private unless that person is Public too.
--   * Group shares, hidden shares, held shares: never.
--   * An @name of a Members-only member in the words is swapped for "a friend".
--   * Checked fresh every time, so switching to Members only turns the page dark right away.
-- Spins are not handled here; they have their own page (/s/<id>, porch_spin_card).
create or replace function public.porch_post_card(p_id uuid)
 returns json
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare p porch_posts; m porch_members; w porch_members; t porch_members; txt text; h text; ph text; img text;
begin
  select * into p from porch_posts where id = p_id;
  if p.id is null or p.hidden_at is not null or p.held_at is not null or p.need = 'moment' then return null; end if;
  if p.group_id is not null then return json_build_object('locked', true); end if;
  select * into m from porch_members where user_id = p.user_id;
  if m.user_id is null or m.frozen_at is not null then return null; end if;
  if m.away_at is not null or coalesce(m.visibility, 'members') <> 'public' then return json_build_object('locked', true); end if;
  if p.wall_of is not null then
    select * into w from porch_members where user_id = p.wall_of;
    if w.user_id is null or w.frozen_at is not null or w.away_at is not null or coalesce(w.visibility, 'members') <> 'public' then
      return json_build_object('locked', true);
    end if;
  end if;
  txt := coalesce(p.body, '');
  -- a Facebook reel share: the raw Facebook link comes out of the words, same as on the Porch
  if coalesce(p.link_preview ->> 'url', '') like 'https://www.facebook.com/reel/%' then
    txt := btrim(regexp_replace(txt, 'https?://([a-z0-9-]+\.)?(facebook\.com|fb\.watch)/\S*', '', 'gi'));
  end if;
  -- an @name of somebody who is not Public becomes "a friend"
  for h in select distinct (regexp_matches(txt, '@([A-Za-z0-9._-]{3,32})', 'g'))[1] loop
    select * into t from porch_members where handle = lower(regexp_replace(h, '[._-]+$', ''));
    if t.user_id is not null and (coalesce(t.visibility, 'members') <> 'public' or t.away_at is not null or t.frozen_at is not null) then
      txt := regexp_replace(txt, '@' || regexp_replace(h, '([.\-])', '\\\1', 'g') || '(?![A-Za-z0-9_])', 'a friend', 'g');
    end if;
  end loop;
  ph := p.photo_paths[1];
  if ph like '/%' then img := 'https://recoverymisfits.org' || ph;
  elsif ph is not null and ph <> '' then img := 'https://rlytvfehbglsjfvprtbp.supabase.co/storage/v1/object/public/porch/' || ph;
  elsif coalesce(p.link_preview ->> 'image', '') like 'https://%' then img := p.link_preview ->> 'image';
  end if;
  return json_build_object(
    'id', p.id, 'handle', m.handle, 'avatar_path', m.avatar_path, 'body', txt, 'image', img,
    'created_at', p.created_at, 'reshare', p.reshare_of is not null,
    'link_title', p.link_preview ->> 'title', 'link_site', p.link_preview ->> 'site');
end $function$;
revoke all on function public.porch_post_card(uuid) from public;
grant execute on function public.porch_post_card(uuid) to anon, authenticated;
