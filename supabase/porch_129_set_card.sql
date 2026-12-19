-- porch_129_set_card.sql (RECORD ONLY - applied live 19 Dec 2026). porch_128 (house notes to typewriter) also applied.
-- The new cards (19-23): the page sets them on the poster's own card post right after posting/editing,
-- so they work before the porch edge function (which clamped to 18) is redeployed.
create or replace function public.porch_set_card(p_post uuid, p_style int) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if p_style not between 0 and 23 then raise exception 'bad card'; end if;
  update porch_posts set card_style = p_style
   where id = p_post and user_id = auth.uid() and card_style is not null
     and coalesce(cardinality(photo_paths),0) = 0;
end $$;
revoke all on function public.porch_set_card(uuid,int) from public, anon;
grant execute on function public.porch_set_card(uuid,int) to authenticated;
