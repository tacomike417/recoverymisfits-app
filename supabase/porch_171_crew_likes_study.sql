-- porch_171 (1 Jan 2027): the crew likes each day's Big Book study post in its first few minutes (Mike: "yeah hook that up").
-- Every 5 minutes: for a study post from the last day, each crew member who hasn't liked it yet does,
-- once the post is as many minutes old as that member's own offset (1 to 12 minutes, different each day).
-- Obeys the same on/off switch as the rest of the crew (fos_switch). Already run live.
create or replace function public.porch_study_likes()
 returns integer language plpgsql security definer set search_path to 'public'
as $function$
declare p record; m record; n int := 0; got int;
begin
  if not coalesce((select live from fos_switch where id = 1), false) then return 0; end if;
  for p in select id, user_id, created_at from porch_posts where need = 'study' and created_at > now() - interval '1 day' loop
    for m in select user_id, handle from porch_members
             where handle in ('wildbill','doc','lois','iggy','silky','ebster','aa3','godsquad','wwjcd') and user_id <> p.user_id loop
      if now() < p.created_at + (1 + abs(hashtext(m.handle || p.id::text)) % 12) * interval '1 minute' then continue; end if;
      insert into porch_reactions (post_id, user_id, kind, created_at)
      values (p.id, m.user_id, case when abs(hashtext(p.id::text || m.handle)) % 4 = 0 then 'hug' else 'proud' end, now())
      on conflict do nothing;
      get diagnostics got = row_count; n := n + got;
    end loop;
  end loop;
  return n;
end $function$;
revoke all on function public.porch_study_likes() from public, anon, authenticated;
select cron.schedule('study-likes', '*/5 * * * *', $$ select public.porch_study_likes(); $$);
