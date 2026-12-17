-- porch_120: THE PORCH FEED ORDER (17 Dec 2026, Mike: "i need to redo the porch algorithm, it is too convoluted").
-- The app asks porch_feed_plan() for the last three weeks of Porch posts, each with what kind of post it is,
-- then lays them out in Mike's repeating pattern (feed/porch.html, planOrder). Nothing here writes anything.
--   kinds of account (porch_feed_kinds): off (retired or message-only), ad (Ohio Peer Supporter, Skivvies),
--   cert (the Certified Misfits), tape (Tape Traders), brand (meme and note-pad pages), house (every other house account).
--   kinds of post (cat): intro, help, real, people, cert, note, meme, spin, tape, ad.
--   rc = comments from real members other than the author (busy posts rise).
create or replace function public.porch_feed_kinds() returns table(user_id uuid, kind text)
language sql stable security definer set search_path to 'public' as $$
  select m.user_id,
    case
      when m.handle in ('spiritualmisfit','anotherdaysober','burnpad','welcomematt')
           or exists (select 1 from porch_house_retired r where r.handle = m.handle) then 'off'
      when m.handle in ('ohiopeersupporter','skivvies') then 'ad'
      when h.source like 'influencer girls%' then 'cert'
      when h.source like 'tape traders%' then 'tape'
      when m.handle in ('recoverymisfits','shitmysponsorsays','soberriot','realmrhyde','starkrecovery','notbuddha') then 'brand'
      else 'house'
    end
  from porch_members m left join house_accounts h on h.handle = m.handle
  where h.handle is not null
     or m.handle in ('recoverymisfits','spiritualmisfit','shitmysponsorsays','anotherdaysober','welcomematt','soberriot',
                     'realmrhyde','skivvies','starkrecovery','ohiopeersupporter','burnpad','notbuddha');
$$;

drop function if exists public.porch_feed_plan();   -- the list of columns changed (ph added 17 Dec)
create or replace function public.porch_feed_plan()
returns table(id uuid, user_id uuid, created_at timestamptz, cat text, rc integer, ph boolean)
language sql stable security invoker set search_path to 'public' as $$
  with k as (select * from porch_feed_kinds()),
  p as (
    select p.id, p.user_id, p.created_at, p.need, p.body, p.card_style, p.reshare_of,
           coalesce(cardinality(p.photo_paths), 0) > 0 as has_photo, k.kind,
           exists (select 1 from porch_spins s where s.post_id = p.id and s.status = 'ready') as is_spin
    from porch_posts p left join k on k.user_id = p.user_id
    where p.group_id is null and p.created_at > now() - interval '21 days'
      and coalesce(p.need, '') <> 'reflect' and coalesce(k.kind, '') <> 'off'
  )
  select p.id, p.user_id, p.created_at,
    case
      when p.is_spin then 'spin'
      when p.kind is null then
        case
          when p.created_at > now() - interval '7 days'
               and exists (select 1 from porch_members m where m.user_id = p.user_id and m.created_at > now() - interval '14 days')
               and not exists (select 1 from porch_posts o where o.user_id = p.user_id and o.group_id is null and o.created_at < p.created_at) then 'intro'
          when p.body ~* '(struggl|relaps|craving|want(ing)? to (drink|use)|hard (night|day|time)|need help|rough (night|day)|can.?t do this|about to (drink|use))' then 'help'
          else 'real'
        end
      when p.kind = 'ad' then 'ad'
      when p.kind = 'cert' then 'cert'
      when p.kind = 'tape' and p.reshare_of is not null then 'tape'
      when p.card_style is not null and not p.has_photo then 'note'
      when p.kind = 'brand' then 'meme'
      else 'people'
    end,
    (select count(*)::int from porch_comments c where c.post_id = p.id and c.user_id <> p.user_id
        and not exists (select 1 from k k2 where k2.user_id = c.user_id)),
    p.has_photo   -- ph: the post has a picture (people slots take pictures first)
  from p
  where p.need is distinct from 'moment' or p.is_spin
  order by p.created_at desc
  limit 700;
$$;
revoke all on function public.porch_feed_kinds() from public;
grant execute on function public.porch_feed_kinds() to anon, authenticated, service_role;
grant execute on function public.porch_feed_plan() to anon, authenticated, service_role;
