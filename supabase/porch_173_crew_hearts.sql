-- porch_173 (2 Jan 2027): the crew hearts real people's comments (Mike: "they definitely need to heart them").
-- Every 5 minutes: a real member's comment from the last day and a half, on a Big Book study post or on any crew post,
-- gets a heart from 2 to 4 crew members, each at their own moment 2 to 40 minutes after the comment went up.
-- Comments about relapse, crisis or a death are left alone, the same as the crew's replies. Obeys the crew on/off switch.
-- Already run live. (house_accounts has handle, not user_id, so real members are found by handle.)
create or replace function public.porch_crew_hearts()
 returns integer language plpgsql security definer set search_path to 'public'
as $function$
declare c record; m record; n int := 0; got int; want int; k int;
begin
  if not coalesce((select live from fos_switch where id = 1), false) then return 0; end if;
  for c in
    select pc.id, pc.created_at
    from porch_comments pc join porch_posts p on p.id = pc.post_id
    where pc.created_at > now() - interval '36 hours'
      and not exists (select 1 from porch_members am join house_accounts h on h.handle = am.handle where am.user_id = pc.user_id)   -- a real member wrote it
      and (p.need = 'study' or p.user_id in (select pm.user_id from porch_members pm where pm.handle in ('wildbill','doc','lois','iggy','silky','ebster','aa3','godsquad','wwjcd','jaywalker')))
      and pc.body !~* '(relaps|slipped|drank again|used again|picked up|suicid|kill myself|end it all|self[- ]?harm|overdos|funeral|passed away|died|hopeless|abuse)'
  loop
    want := 2 + abs(hashtext(c.id::text)) % 3; k := 0;
    for m in select pm.user_id, pm.handle from porch_members pm
             where pm.handle in ('wildbill','doc','lois','iggy','silky','ebster','aa3','godsquad','jaywalker')
             order by hashtext(pm.handle || c.id::text) loop
      k := k + 1; exit when k > want;
      if now() < c.created_at + (2 + abs(hashtext(c.id::text || m.handle)) % 39) * interval '1 minute' then continue; end if;
      insert into porch_comment_hearts (comment_id, user_id, created_at) values (c.id, m.user_id, now()) on conflict do nothing;
      get diagnostics got = row_count; n := n + got;
    end loop;
  end loop;
  return n;
end $function$;
revoke all on function public.porch_crew_hearts() from public, anon, authenticated;
select cron.schedule('crew-hearts', '*/5 * * * *', $$ select public.porch_crew_hearts(); $$);
