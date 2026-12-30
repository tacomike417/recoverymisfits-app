-- porch_165 (30 Dec 2026): the crew comments on about 1 in 3 real members' own Porch posts (fos-reply v2).
-- Each member post is decided once here: skipped / commented / flagged (left alone).
create table if not exists fos_post_seen (
  post_id uuid primary key references porch_posts(id) on delete cascade,
  handle text,
  status text not null,
  comment_id uuid,
  note text,
  created_at timestamptz not null default now()
);
alter table fos_post_seen enable row level security;
-- also applied 30 Dec: porch_164b let fos_queue hold kind 'spin' (Wild Bill's reels)
