-- porch_128_house_notes_typewriter.sql
-- Mike, 19 Dec 2026: house account note posts (Shit My Sponsor Says etc.) switch to the typewriter cards (22, 23)
-- "They got to stand out a little bit more." Old and queued house note posts switch now; new ones switch as they post.
create or replace function public.porch_house_card_typewriter() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if new.card_style is not null and exists (
       select 1 from porch_members m where m.user_id = new.user_id
         and (m.handle in (select handle from house_accounts) or m.handle in ('shitmysponsorsays','recoverymisfits','spiritualmisfit','burnpad'))) then
    new.card_style := 22 + (random() < 0.5)::int;
  end if;
  return new;
end $$;
drop trigger if exists porch_house_card_typewriter on porch_posts;
create trigger porch_house_card_typewriter before insert on porch_posts for each row execute function porch_house_card_typewriter();

update porch_posts p set card_style = 22 + (abs(hashtext(p.id::text)) % 2)
from porch_members m
where m.user_id = p.user_id and p.card_style is not null
  and (m.handle in (select handle from house_accounts) or m.handle in ('shitmysponsorsays','recoverymisfits','spiritualmisfit','burnpad'));

update porch_house_queue set card_style = 22 + (abs(hashtext(coalesce(ext_id, body, handle))) % 2)
where card_style is not null and status = 'waiting';
