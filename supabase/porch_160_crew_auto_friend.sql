-- porch_160 (27 Dec 2026, Mike: "any of those fellowship of the spirit people let a friend request be immediately accepted").
-- A friend request to a Fellowship of the Spirit crew account is accepted the moment it's sent.
-- The person gets the normal "accepted your friend request" alert. No DM is made (house accounts never DM real people).
create table if not exists porch_auto_friend (handle text primary key);
alter table porch_auto_friend enable row level security;
revoke all on porch_auto_friend from anon, authenticated;
insert into porch_auto_friend (handle) values
  ('jaywalker'),('wildbill'),('doc'),('ebster'),('silky'),('iggy'),('aa3'),('wwjcd'),('godsquad'),('lois')
on conflict do nothing;

create or replace function porch_friend_z_auto() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from porch_members m join porch_auto_friend a on a.handle = m.handle where m.user_id = new.to_id) then
    delete from porch_friend_requests where from_id = new.from_id and to_id = new.to_id;
    delete from porch_friend_requests where from_id = new.to_id and to_id = new.from_id;
    insert into porch_friends (a, b) values (least(new.from_id, new.to_id), greatest(new.from_id, new.to_id)) on conflict do nothing;
    delete from porch_notes where user_id = new.to_id and actor_id = new.from_id and kind = 'friend_request';
    perform public.porch_note(new.from_id, new.to_id, 'friend_accept', null, null);
  end if;
  return null;
end $$;
drop trigger if exists porch_friend_z_auto on porch_friend_requests;
create trigger porch_friend_z_auto after insert on porch_friend_requests for each row execute function porch_friend_z_auto();

-- anybody already waiting on one of them: accept now
with w as (
  delete from porch_friend_requests r using porch_members m, porch_auto_friend a
  where m.user_id = r.to_id and a.handle = m.handle returning r.from_id, r.to_id)
insert into porch_friends (a, b) select least(from_id, to_id), greatest(from_id, to_id) from w on conflict do nothing;
