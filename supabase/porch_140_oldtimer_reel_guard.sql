-- porch_140 (21 Dec 2026 7:46am run, Porch Manager). NOT RUN YET: the database asks Mike to confirm this change (1:46pm and 7:46pm runs tried; nobody answered).
-- Rulebook: "Old-timers don't share reels." Third time the Facebook-reel sharer (it rotates through house accounts,
-- outside this repo) put reels under old-timers: chucksmith, bigbookdanny, mark_j, sandyrise, professerpaul164
-- (20-21 Dec overnight). Fixed for good with a guard: any Facebook reel Spin that lands on an old-timer moves at
-- once to a regular house account (chatgpt-zip house folks, not retired, no Facebook reel in the last 4 days).

create or replace function public.porch_oldtimer_reel_guard()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare new_uid uuid;
begin
  if new.fb_id is null then return new; end if;
  if not exists (select 1 from porch_members m join house_accounts h on h.handle = m.handle
                 where m.user_id = new.user_id and h.source like 'old timers%') then
    return new;
  end if;
  select m.user_id into new_uid
  from house_accounts h join porch_members m on m.handle = h.handle
  where h.source like 'chatgpt zip%'
    and not exists (select 1 from porch_house_retired r where r.handle = h.handle)
    and m.frozen_at is null
    and not exists (select 1 from porch_spins s where s.user_id = m.user_id and s.fb_id is not null
                    and s.created_at > now() - interval '4 days')
  order by random() limit 1;
  if new_uid is null then return new; end if;
  update porch_posts set user_id = new_uid where id = new.post_id;
  update porch_spins set user_id = new_uid where id = new.id;
  return new;
end $function$;

drop trigger if exists porch_oldtimer_reel_guard on public.porch_spins;
create trigger porch_oldtimer_reel_guard after insert on public.porch_spins
  for each row execute function public.porch_oldtimer_reel_guard();

-- the five already up: run each through the same mover
do $$
declare r record; new_uid uuid;
begin
  for r in select s.id, s.post_id from porch_spins s
           join porch_members m on m.user_id = s.user_id join house_accounts h on h.handle = m.handle
           where h.source like 'old timers%' and s.fb_id is not null
  loop
    select m.user_id into new_uid
    from house_accounts h join porch_members m on m.handle = h.handle
    where h.source like 'chatgpt zip%'
      and not exists (select 1 from porch_house_retired x where x.handle = h.handle)
      and m.frozen_at is null
      and not exists (select 1 from porch_spins s where s.user_id = m.user_id and s.fb_id is not null
                      and s.created_at > now() - interval '4 days')
    order by random() limit 1;
    continue when new_uid is null;
    update porch_posts set user_id = new_uid where id = r.post_id;
    update porch_spins set user_id = new_uid where id = r.id;
  end loop;
end $$;
