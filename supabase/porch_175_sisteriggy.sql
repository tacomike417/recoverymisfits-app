-- porch_175 (Mike, 2 Jan 2027: "Change Iggy's handle to Sister Iggy all one word"). RUN LIVE 2 Jan 2027 (record only).
-- Her handle is @sisteriggy everywhere a handle is kept; her picture paths (/assets/house/iggy/) stay as they are.
do $$
declare f record; d text;
begin
  update porch_members set handle = 'sisteriggy' where handle = 'iggy';
  update house_accounts set handle = 'sisteriggy' where handle = 'iggy';
  update rm_names set handle = 'sisteriggy' where handle = 'iggy';
  update porch_auto_friend set handle = 'sisteriggy' where handle = 'iggy';
  update fos_queue set handle = 'sisteriggy' where handle = 'iggy';
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and proname in ('porch_study_likes','porch_crew_hearts','porch_iggy_house_tick') loop
    d := pg_get_functiondef(f.oid);
    d := replace(d, '''iggy''', '''sisteriggy''');
    execute d;
  end loop;
end $$;
