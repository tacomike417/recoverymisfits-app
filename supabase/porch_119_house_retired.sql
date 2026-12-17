-- porch_119: RETIRED HOUSE ACCOUNTS (17 Dec 2026, Mike).
-- "spiritual misfit, retire her until spring ... another day sober... stop for now until otherwise noted."
-- A house account listed here posts nothing new to the Porch. Its old posts stay, and it can still like
-- and comment. The daily jobs keep running; their posts for these accounts are simply not saved.
-- TO BRING ONE BACK:  delete from porch_house_retired where handle = 'spiritualmisfit';
create table if not exists public.porch_house_retired (
  handle text primary key,
  until_note text,
  retired_at timestamptz not null default now()
);
alter table public.porch_house_retired enable row level security;

create or replace function public.porch_house_retired_skip() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if exists (select 1 from porch_house_retired r join porch_members m on m.handle = r.handle where m.user_id = new.user_id) then
    return null;   -- skip the post, quietly
  end if;
  return new;
end $$;

drop trigger if exists porch_house_retired_skip on public.porch_posts;
create trigger porch_house_retired_skip before insert on public.porch_posts
  for each row execute function public.porch_house_retired_skip();

insert into public.porch_house_retired (handle, until_note) values
  ('spiritualmisfit', 'until spring 2027'),
  ('anotherdaysober', 'until Mike says otherwise')
on conflict (handle) do nothing;
