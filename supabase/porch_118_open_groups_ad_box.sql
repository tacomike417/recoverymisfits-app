-- porch_118 (15 Dec 2026). ALREADY APPLIED to the live database. This file is the record.
--
-- Mike: "just let them make a group ... if I want to come in, start a group right now with
-- one person, and as long as I wasn't being an asshole, my group can stick around."
-- And: "anyone who runs a group ... they have their own little ad box there that they can use."
--
-- 1. OPEN GROUPS. Anybody with a confirmed account starts a group, alone, and it opens right away.
--    No 30-day wait, no Co-keeper needed, no moderator approval. A group no longer closes for being quiet.
--    A moderator can still close a group (porch_group_set_open) and still reads reports.
--    One brake against spam: 3 new groups a day per person (moderators are not limited).
-- 2. THE KEEPER'S AD BOX. porch_groups.ad holds one small ad per group. Only a keeper sets it,
--    a keeper or a moderator takes it down. The link has to be https.

create or replace function public.porch_group_can_start()
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select auth.uid() is not null and public.porch_verified(auth.uid());
$function$;

-- p_cokeeper stays in the signature so phones still running the old page keep working. It is ignored.
create or replace function public.porch_group_start(p_name text, p_about text, p_who text, p_kind text, p_cokeeper uuid)
 returns uuid language plpgsql security definer set search_path to 'public'
as $function$
declare me uuid := auth.uid(); g uuid;
begin
  if me is null or not public.porch_verified(me) then raise exception 'Confirm who you are first.' using errcode = 'P0001'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 3 and 40 then raise exception 'Give the group a name, 3 to 40 letters.' using errcode = 'P0001'; end if;
  if exists (select 1 from porch_groups where lower(btrim(name)) = lower(btrim(p_name)) and status in ('waiting_cokeeper', 'waiting_review', 'open')) then
    raise exception 'There''s already a group with that name.' using errcode = 'P0001';
  end if;
  if not public.porch_is_mod(me) and (select count(*) from porch_groups where keeper_id = me and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'That''s three groups today. Start the next one tomorrow.' using errcode = 'P0001';
  end if;
  insert into porch_groups (name, about, who_for, kind, keeper_id, cokeeper_id, status, approved_at, last_share_at)
  values (btrim(p_name), left(btrim(coalesce(p_about, '')), 200), left(btrim(coalesce(p_who, '')), 120),
          case when p_kind = 'ask' then 'ask' else 'open' end, me, null, 'open', now(), now())
  returning id into g;
  insert into porch_group_members (group_id, user_id) values (g, me) on conflict do nothing;
  return g;
end $function$;

-- Groups stick around. The 75-day heads-up and the 90-day close are gone.
create or replace function public.porch_groups_sweep()
 returns void language plpgsql security definer set search_path to 'public'
as $function$
begin
  return;
end $function$;

alter table public.porch_groups add column if not exists ad jsonb;

create or replace function public.porch_group_set_ad(p_group uuid, p_ad jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare me uuid := auth.uid(); g porch_groups; a jsonb; v_url text; v_head text; v_pts jsonb; mine boolean;
begin
  select * into g from porch_groups where id = p_group;
  if g.id is null then raise exception 'That group isn''t here anymore.' using errcode = 'P0001'; end if;
  mine := me is not null and (me = g.keeper_id or me = g.cokeeper_id);
  if not (mine or public.porch_is_mod(me)) then raise exception 'Only a keeper can change the ad box.' using errcode = '42501'; end if;
  if p_ad is null or jsonb_typeof(p_ad) <> 'object' then
    update porch_groups set ad = null where id = p_group;
    return null;
  end if;
  if not mine then raise exception 'Only a keeper can change the ad box.' using errcode = '42501'; end if;
  if g.status <> 'open' then raise exception 'This group isn''t open.' using errcode = 'P0001'; end if;
  v_url := btrim(coalesce(p_ad->>'url', ''));
  if char_length(v_url) > 300 or v_url !~* '^https://[a-z0-9-]+(\.[a-z0-9-]+)+(/[^\s<>"'']*)?$' then
    raise exception 'Add the link people go to, like https://yoursite.com' using errcode = 'P0001';
  end if;
  v_head := left(btrim(coalesce(p_ad->>'headline', '')), 80);
  if char_length(v_head) < 3 then raise exception 'Give it a headline.' using errcode = 'P0001'; end if;
  select coalesce(jsonb_agg(left(btrim(x), 24)), '[]'::jsonb) into v_pts
    from (select x from jsonb_array_elements_text(case when jsonb_typeof(p_ad->'points') = 'array' then p_ad->'points' else '[]'::jsonb end) x
           where btrim(x) <> '' limit 4) s;
  a := jsonb_build_object(
    'headline', v_head,
    'url', v_url,
    'name', left(btrim(coalesce(p_ad->>'name', '')), 40),
    'tagline', left(btrim(coalesce(p_ad->>'tagline', '')), 60),
    'points', v_pts,
    'code', upper(left(regexp_replace(coalesce(p_ad->>'code', ''), '[^A-Za-z0-9-]', '', 'g'), 20)),
    'code_note', left(btrim(coalesce(p_ad->>'code_note', '')), 60),
    'color', case when lower(coalesce(p_ad->>'color', '')) in ('#3d2a6b', '#0b5563', '#7a1f1f', '#1f4d2b', '#1b2a4a', '#1c1a16') then lower(p_ad->>'color') else '#3d2a6b' end,
    'at', now());
  update porch_groups set ad = a where id = p_group;
  return a;
end $function$;

revoke all on function public.porch_group_set_ad(uuid, jsonb) from public, anon;
grant execute on function public.porch_group_set_ad(uuid, jsonb) to authenticated, service_role;

-- The Ohio Peer Supporters group's ad. PORCH30 is a real Ohio Peer Supporter promo code (ops_codes: 30 days, no end date,
-- no limit on uses, one per person). The link carries the code so it is applied for them.
update public.porch_groups set ad = jsonb_build_object(
  'headline', 'Less paperwork. More peer support.',
  'url', 'https://ohiopeersupporter.com/?code=PORCH30',
  'name', 'Ohio Peer Supporter',
  'tagline', 'Get certified, stay certified',
  'points', jsonb_build_array('Client timer', 'Mileage', '600+ CEUs', 'Renewal packet'),
  'code', 'PORCH30', 'code_note', 'One full month free, use code', 'color', '#3d2a6b', 'at', now())
 where slug = 'ohio-peer-supporters';
