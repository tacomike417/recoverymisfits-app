-- porch_121_drama.sql  (RECORD ONLY - already applied live 18 Dec 2026)
-- Mike, 18 Dec 2026: drama threads on the Porch, and five old-timer house accounts who close them out.
--   "no bashing each other programs ... the drama can unfold for 75% of the comments then the old guys come in
--    and keep it simple, keep it kind, and offer comments of self reflection rather than arguing"
-- The threads are written and posted by supabase/functions/porch-drama (see the top of that file).
--   Approve a draft:   update porch_drama set status = 'approved' where id = N;
--   Stop everything:   update porch_drama_cfg set paused = true;
--   One a day by itself, no approval: update porch_drama_cfg set auto = true;

create table if not exists public.porch_drama (
  id bigint generated always as identity primary key,
  post_id uuid references public.porch_posts(id) on delete set null,
  starter text not null,
  question text not null,
  lines jsonb not null,
  status text not null default 'draft' check (status in ('draft','approved','live','done','killed')),
  made_at timestamptz not null default now()
);
alter table public.porch_drama enable row level security;
create table if not exists public.porch_drama_cfg (
  id int primary key default 1 check (id = 1),
  paused boolean not null default false,
  auto boolean not null default false
);
alter table public.porch_drama_cfg enable row level security;
insert into public.porch_drama_cfg (id, paused, auto) values (1, false, false) on conflict (id) do nothing;

-- THE OLD-TIMERS: made with porch_house_make(handle, name, bio, null, null, persona, 'old timers (Dec 2026)'),
-- persona.role = 'oldtimer', member dates set back to early October 2026 so they are not "new folks".
--   professerpaul164 (Paul), chucksmith (Chuck Smith), sandyrise (Sandy), bigbookdanny (Danny), mark_j (Mark_J)
-- Handles are lower case only (porch_members_handle_check), so Mark_J's handle is mark_j and his name shows as Mark_J.
-- House Buzz skips persona.role 'oldtimer' (they only speak in drama threads).

-- 18 Dec 2026: notes for the thread writer, changed with SQL, no deploy needed
alter table public.porch_drama_cfg add column if not exists notes text;
