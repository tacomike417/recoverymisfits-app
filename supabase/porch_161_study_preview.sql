-- porch_161 (27 Dec 2026): Mike — "unlock the jaywalker's profile and all that big book study for Corinna".
-- People on porch_study_previewers see every planned day on @jaywalker's page before it posts. Nobody else does.
create table if not exists porch_study_previewers (user_id uuid primary key, note text, added_at timestamptz default now());
alter table porch_study_previewers enable row level security;
revoke all on porch_study_previewers from anon, authenticated;
insert into porch_study_previewers (user_id, note) values ('f318ecae-b08b-4dfe-8936-905b855f2891', 'Corinna (@fire_l0ve)') on conflict do nothing;
create or replace function porch_study_preview() returns setof jsonb
language sql stable security definer set search_path = public as $$
  select p.data || jsonb_build_object('day', p.day, 'preview', true,
    'media_thumb', case when p.data->>'media' ~ '\.mp4$' then regexp_replace(p.data->>'media', '\.mp4$', '-cover.jpg') else p.data->>'media' end)
  from porch_study_plan p
  where exists (select 1 from porch_study_previewers v where v.user_id = auth.uid())
    and not exists (select 1 from porch_study s where s.day = p.day)
  order by p.day;
$$;
revoke all on function porch_study_preview() from public, anon;
grant execute on function porch_study_preview() to authenticated;
