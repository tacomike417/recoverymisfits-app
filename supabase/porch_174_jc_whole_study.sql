-- porch_174 (Mike, 2 Jan 2027): the whole Joe & Charlie study can be swiped through in the Spins player,
-- while the Porch still gets one new part a day. RUN LIVE 2 Jan 2027 (record only).
create or replace function public.porch_jc_all()
returns json language sql stable security definer set search_path to 'public' as $$
  select coalesce(json_agg(json_build_object(
    'part_no', part_no, 'step', step, 'day', day, 'talk_title', talk_title, 'bb_page', bb_page, 'caption', caption,
    'video_guid', video_guid, 'length_s', length_s, 'resolutions', resolutions, 'spin_id', spin_id, 'posted', posted_at is not null)
    order by part_no), '[]'::json)
  from porch_jc_parts where video_guid is not null
$$;
grant execute on function public.porch_jc_all() to anon, authenticated;

create or replace function public.porch_jc_save(p_part integer, p_pos real)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then return; end if;
  if not exists (select 1 from porch_jc_parts where part_no = p_part and video_guid is not null) then return; end if;
  insert into porch_jc_progress (user_id, part_no, pos_s, updated_at)
  values (auth.uid(), p_part, greatest(0, least(coalesce(p_pos, 0), 600)), now())
  on conflict (user_id) do update set part_no = excluded.part_no, pos_s = excluded.pos_s, updated_at = now();
end $$;
