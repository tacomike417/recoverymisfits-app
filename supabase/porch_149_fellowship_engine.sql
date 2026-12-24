-- porch_149_fellowship_engine.sql (24 Dec 2026, Mike: Season 1 "Fellowship of the Spirit", game plan step 1).
-- THE POSTING ENGINE. Built and SWITCHED OFF. Nothing posts until fos_switch.live = true (Mike says go).
-- One row in fos_queue = one thing a crew member does at a set time:
--   post    : a share (words, pictures, or a saying card)          -> porch_posts
--   comment : a comment on a post (ref_parent = the post's ref)    -> porch_comments  (pictures as [pic:/path])
--   reply   : a reply under a comment (ref_parent = the comment's ref)
--   react   : a reaction on a post (rkind proud/metoo/laugh/hug)   -> porch_reactions
--   cheart  : a heart on a comment (ref_parent = the comment's ref) -> porch_comment_hearts
-- Rows point at each other by ref (e.g. 'c1-d03-p1'), so a whole two-week script loads in one go.
-- A row whose parent isn't up yet waits. A row more than 2 days late is marked 'missed', never dumped late.

create table if not exists public.fos_queue (
  id          bigserial primary key,
  chapter     text not null,                 -- 'c1' .. 'c6', 'epilogue'
  ref         text not null unique,           -- this row's name in the script
  kind        text not null check (kind in ('post','comment','reply','react','cheart')),
  handle      text not null,
  due         timestamptz not null,
  body        text,
  photo_paths text[] not null default '{}',
  card_style  int,
  need        text not null default 'talk',
  ref_parent  text,
  rkind       text,
  note        text,
  status      text not null default 'waiting' check (status in ('waiting','done','missed','held')),
  made_id     uuid,
  done_at     timestamptz,
  made_at     timestamptz not null default now()
);
create index if not exists fos_queue_due on public.fos_queue (status, due);
alter table public.fos_queue enable row level security;
revoke all on public.fos_queue from anon, authenticated;

create table if not exists public.fos_switch (id int primary key default 1 check (id = 1), live boolean not null default false, changed_at timestamptz default now());
insert into public.fos_switch (id, live) values (1, false) on conflict (id) do nothing;
alter table public.fos_switch enable row level security;
revoke all on public.fos_switch from anon, authenticated;

create or replace function public.fos_tick(force boolean default false) returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0; uid uuid; par uuid; par_post uuid; newid uuid;
begin
  if not force and not coalesce((select live from fos_switch where id = 1), false) then return 0; end if;
  update fos_queue set status = 'missed' where status = 'waiting' and due < now() - interval '2 days';
  for r in select * from fos_queue where status = 'waiting' and due <= now() order by due, id limit 300 loop
    select user_id into uid from porch_members where handle = r.handle;
    if uid is null then update fos_queue set status = 'held', note = coalesce(note,'') || ' [no such handle]' where id = r.id; continue; end if;
    par := null; par_post := null;
    if r.ref_parent is not null then
      select made_id into par from fos_queue where ref = r.ref_parent and status = 'done';
      if par is null then continue; end if;                       -- parent not up yet: wait
    end if;
    if r.kind = 'post' then
      insert into porch_posts (id, user_id, need, body, photo_paths, card_style, created_at)
      values (gen_random_uuid(), uid, coalesce(r.need,'talk'), r.body, r.photo_paths, r.card_style, now()) returning id into newid;
    elsif r.kind = 'comment' then
      insert into porch_comments (id, post_id, user_id, body, created_at)
      values (gen_random_uuid(), par, uid, r.body, now()) returning id into newid;
    elsif r.kind = 'reply' then
      select post_id into par_post from porch_comments where id = par;
      insert into porch_comments (id, post_id, user_id, body, parent_id, created_at)
      values (gen_random_uuid(), par_post, uid, r.body, par, now()) returning id into newid;
    elsif r.kind = 'react' then
      insert into porch_reactions (post_id, user_id, kind, created_at) values (par, uid, coalesce(r.rkind,'proud'), now()) on conflict do nothing;
      newid := par;
    elsif r.kind = 'cheart' then
      insert into porch_comment_hearts (comment_id, user_id, created_at) values (par, uid, now()) on conflict do nothing;
      newid := par;
    end if;
    update fos_queue set status = 'done', done_at = now(), made_id = newid where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.fos_tick(boolean) from public, anon, authenticated;

-- every 5 minutes; does nothing while fos_switch.live is false
select cron.unschedule('fos-tick') where exists (select 1 from cron.job where jobname = 'fos-tick');
select cron.schedule('fos-tick', '*/5 * * * *', $job$ select public.fos_tick(); $job$);

select 'READY. Fellowship engine built, switched OFF.' as status;
