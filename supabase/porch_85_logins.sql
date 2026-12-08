-- porch_85_logins.sql  (8 Dec 2026, Mike: "same log in system as ops")
-- Google, an emailed code, and the phone's lock, like Ohio Peer Supporter.
--
-- THE BIG CHANGE: a username no longer comes from the account's email.
-- Until now every account was <username>@rm.invalid and the whole site read the
-- name off the front of that address. A Google or email account has a real
-- address, so the name gets its own home: rm_names. Every old account is copied
-- in first, so nothing changes for anybody already here.
--
-- Safe to run more than once.

-- 1. the names ---------------------------------------------------------------
create table if not exists public.rm_names (
  user_id    uuid primary key references auth.users on delete cascade,
  handle     text not null unique check (handle ~ '^[a-z0-9._-]{3,32}$'),
  created_at timestamptz not null default now()
);
alter table public.rm_names enable row level security;        -- no policies: only the functions below read it

insert into public.rm_names (user_id, handle)
select id, lower(split_part(email, '@', 1)) from auth.users
where email like '%@rm.invalid'
on conflict do nothing;

create or replace function public.rm_name_of(p uuid) returns text
language sql stable security definer set search_path = public as $$
  select handle from public.rm_names where user_id = p
$$;

-- the old username + password sign-up (still used by skivvies.html) keeps filling it in
create or replace function public.rm_names_signup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email like '%@rm.invalid' then
    insert into public.rm_names (user_id, handle) values (new.id, lower(split_part(new.email, '@', 1)))
    on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists rm_names_signup on auth.users;
create trigger rm_names_signup after insert on auth.users for each row execute function public.rm_names_signup();

-- 2. who am I: my name, and whether the account has a real email or Google on it.
--    With one of those, the account is a confirmed Porch member (Mike: "Google = confirmed").
create or replace function public.rm_me() returns json
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); h text; mail boolean;
begin
  if me is null then return json_build_object('name', null, 'mail', false); end if;
  h := public.rm_name_of(me);
  mail := exists (select 1 from auth.users u where u.id = me and u.email not like '%@rm.invalid' and u.email_confirmed_at is not null)
       or exists (select 1 from auth.identities i where i.user_id = me and i.provider = 'google');
  if mail and h is not null then
    insert into porch_members (user_id, handle, verified_at) values (me, h, now())
    on conflict (user_id) do update set verified_at = coalesce(porch_members.verified_at, now());
  end if;
  return json_build_object('name', h, 'mail', mail);
end $$;

-- 3. a brand-new Google or email account picks its name, once
create or replace function public.rm_set_name(p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n text := lower(btrim(coalesce(p_name, '')));
begin
  if me is null then return 'signed-out'; end if;
  if exists (select 1 from rm_names where user_id = me) then return 'already'; end if;
  if n !~ '^[a-z0-9._-]{3,32}$' then return 'bad'; end if;
  if public.name_blocked(n)
     or exists (select 1 from rm_names where handle = n)
     or exists (select 1 from porch_members where handle = n)
     or exists (select 1 from auth.users where email = n || '@rm.invalid') then
    return 'taken';
  end if;
  insert into rm_names (user_id, handle) values (me, n);
  perform public.rm_me();                                  -- the Porch member row, confirmed
  return 'ok';
end $$;

revoke all on function public.rm_me(), public.rm_set_name(text) from public, anon;
grant execute on function public.rm_me(), public.rm_set_name(text) to authenticated;

-- 4. the porch-confirm door now keeps the email (Mike: "remove that whole throw away email thing")
alter table public.porch_identity add column if not exists pending_email text;

-- 5. everything that read the name off the email reads rm_names instead
create or replace function public.porch_join() returns void
language plpgsql security definer set search_path = public as $$
declare h text; t boolean;
begin
  if auth.uid() is null then return; end if;
  h := public.rm_name_of(auth.uid());
  if h is null or h !~ '^[a-z0-9._-]{3,32}$' then return; end if;
  t := exists (select 1 from porch_testers where handle = h);
  insert into porch_members (user_id, handle, verified_at)
  values (auth.uid(), h, case when t then now() end)
  on conflict (user_id) do update
    set verified_at = coalesce(porch_members.verified_at, excluded.verified_at);
end $$;

do $$
declare f text; d text;
begin
  foreach f in array array['porch_beta_join','cornerstones_is_board','prayer_jar_ok','rm_stats_ok','rm_admin_stats','rm_admin_user'] loop
    select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace s on s.oid = p.pronamespace
    where s.nspname = 'public' and p.proname = f;
    if d is null then continue; end if;
    d := replace(d, 'select lower(split_part(email, ''@'', 1)) into h from auth.users where id = me', 'h := public.rm_name_of(me)');
    d := replace(d, 'lower(split_part(u.email, ''@'', 1))', 'public.rm_name_of(u.id)');
    d := replace(d, 'lower(split_part(x.email, ''@'', 1))', 'public.rm_name_of(x.id)');
    d := replace(d, 'lower(split_part(email, ''@'', 1))', 'public.rm_name_of(id)');      -- rm_stats_ok
    if d ~ 'split_part\(\s*\w*\.?email' then raise exception 'still reads the email: %', f; end if;
    execute d;
  end loop;
end $$;

-- 6. sign-in codes and password-try counts for the rm-auth function (nothing readable in here:
--    the key is a scrambled fingerprint of the email or the username)
create table if not exists public.rm_login_codes (
  k           text primary key,
  code_hash   text,
  expires     timestamptz,
  tries       integer not null default 0,
  sends       integer not null default 0,
  sends_since timestamptz not null default now()
);
alter table public.rm_login_codes enable row level security;   -- no policies: the function only

-- 7. the names wall: an old-style sign-up can't take a name a Google or email account has
create or replace function public.names_wall_signup() returns trigger
language plpgsql security definer set search_path = public as $$
declare h text := lower(split_part(coalesce(new.email, ''), '@', 1)); bad boolean := false;
begin
  if new.email is null or new.email not like '%@rm.invalid' then return new; end if;
  begin
    bad := name_blocked(h);
    delete from name_passes where handle = h;           -- a pass works one time
  exception when others then bad := false; end;
  if bad or exists (select 1 from rm_names where handle = h) then raise exception 'name_taken' using errcode = '23505'; end if;
  return new;
end $$;

-- 8. somebody backs out before picking a name: the empty account is thrown out, so the Google
--    account it was made from is free to be hooked up to their real one. Only ever a nameless,
--    brand-new account; anything with a name is left alone.
create or replace function public.rm_drop_me() returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then return 'signed-out'; end if;
  if exists (select 1 from rm_names where user_id = me) or exists (select 1 from porch_members where user_id = me) then return 'kept'; end if;
  delete from public.profiles where id = me;
  delete from auth.users where id = me and created_at > now() - interval '1 day';
  return 'ok';
end $$;
revoke all on function public.rm_drop_me() from public, anon;
grant execute on function public.rm_drop_me() to authenticated;
