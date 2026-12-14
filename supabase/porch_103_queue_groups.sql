-- porch_103 (14 Dec 2026, v3.34): the house queue can post inside a group.
-- Mike: an "Ohio Peer Supporters" group on Recovery Misfits, run by @ohiopeersupporter, filled with
-- our news, our CEUs and a weekly free-webinar roundup. Already run on the live database.
alter table public.porch_house_queue add column if not exists group_id uuid references public.porch_groups(id) on delete set null;
