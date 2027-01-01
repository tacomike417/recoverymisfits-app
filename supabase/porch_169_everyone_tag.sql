-- porch_169_everyone_tag.sql  (1 Jan 2027, Mike)
-- Mike: "i need one of those @everyone tags put in here people can use". His picks:
--   who gets the alert: every member of the site
--   how often: once a day each. A second @everyone from the same person that day still posts, but sends no alerts.
-- In a COMMENT, @everyone sends a "tagged you" alert to every real member (confirmed, not frozen).
-- House accounts do not get one. Blocks still count (porch_note checks them).
-- Nobody can take "everyone" as a handle.

create table if not exists public.porch_everyone_uses (
  user_id    uuid not null,
  comment_id uuid,
  used_at    timestamptz not null default now()
);
create index if not exists porch_everyone_uses_who on public.porch_everyone_uses (user_id, used_at desc);
alter table public.porch_everyone_uses enable row level security;
revoke all on public.porch_everyone_uses from anon, authenticated;

alter table public.porch_members drop constraint if exists porch_members_no_everyone;
alter table public.porch_members add constraint porch_members_no_everyone check (lower(handle) <> 'everyone');

create or replace function public.porch_note_comment()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare owner uuid; pa uuid; u uuid;
begin
  select user_id into owner from porch_posts where id = new.post_id;
  if new.parent_id is not null then
    select user_id into pa from porch_comments where id = new.parent_id;
    perform public.porch_note(pa, new.user_id, 'reply', new.post_id, new.id);
  end if;
  if owner is distinct from pa then
    perform public.porch_note(owner, new.user_id, 'comment', new.post_id, new.id);
  end if;
  for u in select * from public.porch_mentioned(new.body) loop
    if u is distinct from owner and u is distinct from pa then
      perform public.porch_note(u, new.user_id, 'mention', new.post_id, new.id);
    end if;
  end loop;
  -- @everyone: once a day per person
  if coalesce(new.body, '') ~* '(^|[^[:alnum:]_@/.])@everyone($|[^[:alnum:]_])'
     and not exists (select 1 from porch_everyone_uses where user_id = new.user_id and used_at > now() - interval '1 day') then
    insert into porch_everyone_uses (user_id, comment_id) values (new.user_id, new.id);
    for u in select m.user_id from porch_members m
              where m.verified_at is not null and m.frozen_at is null
                and not exists (select 1 from house_accounts h where h.handle = m.handle) loop
      if u is distinct from owner and u is distinct from pa then
        perform public.porch_note(u, new.user_id, 'mention', new.post_id, new.id);
      end if;
    end loop;
  end if;
  return new;
end $function$;

select 'READY. @everyone works in comments, once a day each.' as status;
