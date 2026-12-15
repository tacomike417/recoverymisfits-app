-- porch_107_new_folks_no_quiet.sql  (RECORD ONLY - already applied live 14 Dec 2026)
-- Mike: take the 40 quiet house accounts out of "Welcome our new folks".
CREATE OR REPLACE FUNCTION public.porch_new_folks()
 RETURNS TABLE(user_id uuid, handle text, avatar_path text, real_name text, post_id uuid)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select m.user_id, m.handle, m.avatar_path, m.real_name,
         (select p.id from porch_posts p
           where p.user_id = m.user_id and p.hidden_at is null and p.group_id is null
           order by p.created_at limit 1)
  from porch_members m
  where m.created_at > now() - interval '14 days'
    and m.verified_at is not null
    and m.frozen_at is null and m.away_at is null
    and m.user_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
    and (public.porch_verified(auth.uid()) or public.porch_is_mod(auth.uid()) or m.visibility = 'public')
    and not public.porch_house(m.user_id)
    and not exists (select 1 from house_accounts h where h.handle = m.handle and h.source like '%(quiet 40)%')
    and not public.porch_blocked(auth.uid(), m.user_id)
  order by m.created_at desc
  limit 20;
$function$;
