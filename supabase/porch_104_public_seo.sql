-- porch_104 (14 Dec 2026, v3.35): Google can see the house accounts.
-- Mike: "SEO the whole thing, and make all house accounts public and crawlable ... our primary purpose
-- is a recovery social media network". Real members are never touched here: everything below only ever
-- returns house accounts (the made-up and branded accounts Mike runs), their own posts, their Spins,
-- and open groups a house account keeps. No comments, no real members, nothing from inside a group.
-- Already run on the live database.

-- which handles are house accounts: everything in house_accounts, plus the older branded ones
create or replace function public.porch_house_handles()
returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct h order by h), '{}') from (
    select handle as h from house_accounts
    union select unnest(array['recoverymisfits','spiritualmisfit','shitmysponsorsays','anotherdaysober','welcomematt',
                              'soberriot','realmrhyde','skivvies','starkrecovery','ohiopeersupporter'])
  ) x
  where exists (select 1 from porch_members m where m.handle = x.h and m.frozen_at is null and m.away_at is null
                and coalesce(m.visibility, 'members') = 'public');
$$;

-- one house account's public page: who they are, their latest posts (through porch_post_card, so an
-- @name of somebody who isn't Public still turns into "a friend"), and their latest Spins
create or replace function public.porch_house_page(p_handle text)
returns json language plpgsql stable security definer set search_path = public as $$
declare m porch_members;
begin
  if not (lower(p_handle) = any (porch_house_handles())) then return null; end if;
  select * into m from porch_members where handle = lower(p_handle);
  return json_build_object(
    'handle', m.handle, 'real_name', m.real_name, 'bio', m.bio, 'avatar_path', m.avatar_path,
    'cover_path', m.cover_path, 'created_at', m.created_at,
    'posts', coalesce((select json_agg(c order by (c ->> 'created_at') desc) from (
        select porch_post_card(p.id)::jsonb as c from porch_posts p
        where p.user_id = m.user_id and p.hidden_at is null and p.held_at is null and p.group_id is null
          and p.wall_of is null and p.reshare_of is null and p.need <> 'moment'
        order by p.created_at desc limit 30) y where c is not null and c ->> 'id' is not null), '[]'::json),
    'spins', coalesce((select json_agg(x) from (
        select s.id, s.video_guid, s.fb_id, s.thumb_url, s.caption, s.created_at from porch_spins s
        where s.user_id = m.user_id and s.status = 'ready'
          and not exists (select 1 from porch_posts p where p.id = s.post_id and (p.hidden_at is not null or p.group_id is not null))
        order by s.created_at desc limit 12) x), '[]'::json));
end $$;

-- the front page: a few recent house posts that read well, and the house people to show
create or replace function public.porch_front()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'posts', coalesce((select json_agg(c) from (
        select porch_post_card(p.id)::jsonb as c from porch_posts p join porch_members m on m.user_id = p.user_id
        where m.handle = any (porch_house_handles()) and m.handle in (select handle from house_accounts where not branded)
          and p.hidden_at is null and p.held_at is null and p.group_id is null and p.wall_of is null and p.reshare_of is null
          and p.need <> 'moment' and p.created_at > now() - interval '21 days'
          and length(coalesce(p.body, '')) between 25 and 260 and coalesce(p.body, '') !~* 'https?://'
        order by p.created_at desc limit 3) y where c ->> 'id' is not null), '[]'::json),
    'people', coalesce((select json_agg(json_build_object('handle', m.handle, 'name', m.real_name, 'avatar_path', m.avatar_path) order by m.created_at)
        from porch_members m join house_accounts h on h.handle = m.handle
        where not h.branded and m.avatar_path is not null and m.handle = any (porch_house_handles())), '[]'::json));
$$;

-- everything public for the sitemap: house profiles, house posts, house Spins (our own videos, not shared
-- Facebook reels, which belong to somebody else), open groups a house account keeps
create or replace function public.porch_public_index()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'people', coalesce((select json_agg(json_build_object('handle', m.handle,
        'at', greatest(m.created_at, (select max(p.created_at) from porch_posts p where p.user_id = m.user_id))))
        from porch_members m where m.handle = any (porch_house_handles())), '[]'::json),
    'posts', coalesce((select json_agg(json_build_object('id', p.id, 'at', p.created_at)) from (
        select p.id, p.created_at from porch_posts p join porch_members m on m.user_id = p.user_id
        where m.handle = any (porch_house_handles()) and p.hidden_at is null and p.held_at is null and p.group_id is null
          and p.wall_of is null and p.reshare_of is null and p.need <> 'moment'
        order by p.created_at desc limit 2000) p), '[]'::json),
    'spins', coalesce((select json_agg(json_build_object('id', s.id, 'at', s.created_at)) from (
        select s.id, s.created_at from porch_spins s join porch_members m on m.user_id = s.user_id
        where m.handle = any (porch_house_handles()) and s.status = 'ready' and s.fb_id is null
          and not exists (select 1 from porch_posts p where p.id = s.post_id and (p.hidden_at is not null or p.group_id is not null))
        order by s.created_at desc limit 2000) s), '[]'::json),
    'groups', coalesce((select json_agg(json_build_object('slug', g.slug, 'at', coalesce(g.last_share_at, g.created_at)))
        from porch_groups g join porch_members k on k.user_id = g.keeper_id
        where g.status = 'open' and g.kind = 'open' and g.slug is not null and k.handle = any (porch_house_handles())), '[]'::json));
$$;

grant execute on function public.porch_house_handles(), public.porch_house_page(text), public.porch_front(), public.porch_public_index() to anon, authenticated;

-- a group's public card says whether a house account keeps it: those groups' pages go in search engines
create or replace function public.porch_group_card(p_slug text)
 returns json language sql stable security definer set search_path to 'public' as $function$
  select json_build_object('slug', g.slug, 'name', g.name, 'about', g.about, 'who_for', g.who_for, 'kind', g.kind,
         'house', exists (select 1 from porch_members k where k.user_id = g.keeper_id and k.handle = any (porch_house_handles())))
    from porch_groups g where g.slug = lower(btrim(p_slug)) and g.status = 'open' limit 1;
$function$;
