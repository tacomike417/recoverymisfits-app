-- porch_131 (19 Dec 2026, Mike: "Make the AA guys card posts. A variety of different ones.")
-- The AA crew's words-only Porch posts (320 letters or less, no link) go on a card, picked at random from the 8 cards
-- (3 handwriting, 3 bold, 2 typewriter). The typewriter rule for other house accounts (porch_128) skips the AA crew.
create or replace function public.porch_house_card_typewriter() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if new.card_style is not null
     and not exists (select 1 from house_aa_crew c where c.user_id = new.user_id)
     and exists (
       select 1 from porch_members m where m.user_id = new.user_id
         and (m.handle in (select handle from house_accounts) or m.handle in ('shitmysponsorsays','recoverymisfits','spiritualmisfit','burnpad'))) then
    new.card_style := 22 + (random() < 0.5)::int;
  end if;
  return new;
end $$;

create or replace function public.porch_aa_card() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare picks int[] := array[0,16,17,19,20,21,22,23];
begin
  if new.group_id is null and new.reshare_of is null and new.link_preview is null
     and coalesce(array_length(new.photo_paths,1),0) = 0 and new.body is not null
     and length(new.body) <= 320 and array_length(string_to_array(new.body, E'\n'),1) <= 10
     and new.body !~ 'https?://'
     and exists (select 1 from house_aa_crew c where c.user_id = new.user_id) then
    new.card_style := picks[1 + floor(random()*8)::int];
  end if;
  return new;
end $$;
drop trigger if exists porch_aa_card on porch_posts;
create trigger porch_aa_card before insert on porch_posts for each row execute function porch_aa_card();

update porch_posts p set card_style = (array[0,16,17,19,20,21,22,23])[1 + abs(hashtext(p.id::text)) % 8]
where p.user_id in (select user_id from house_aa_crew)
  and p.group_id is null and p.reshare_of is null and p.link_preview is null
  and coalesce(array_length(p.photo_paths,1),0) = 0 and p.body is not null
  and length(p.body) <= 320 and array_length(string_to_array(p.body, E'\n'),1) <= 10
  and p.body !~ 'https?://';
