-- porch_144_house_creepy_guys.sql (24 Dec 2026, Mike: "have some of our creepy dudes post selfies"; picked "Make 3 new creepy guys").
-- Three new house accounts, cringe but harmless: never DM anyone, never comment on real members, no flirting with real members.

do $$
declare u uuid; mail text := 'rickyvapes@rm.invalid';
begin
  select id into u from auth.users where email = mail;
  if u is null then
    u := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
      email_change, email_change_token_new, email_change_token_current, phone_change, phone_change_token,
      reauthentication_token, email_change_confirm_status, is_sso_user, is_anonymous)
    values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', mail, '', now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('sub', u::text, 'email', mail, 'email_verified', true, 'phone_verified', false),
      now(), now(), '', '', '', '', '', '', '', '', 0, false, false);
    insert into auth.identities (id, user_id, provider, provider_id, identity_data, created_at, updated_at)
    values (gen_random_uuid(), u, 'email', u::text,
      jsonb_build_object('sub', u::text, 'email', mail, 'email_verified', false, 'phone_verified', false), now(), now());
  end if;
  insert into porch_greet (user_id, m_due, m_done, m_result, i_due, i_done, i_result, c_done, c_result)
  values (u, now(), now(), 'house account', now(), now(), 'house account', now(), 'house account')
  on conflict (user_id) do nothing;
  insert into porch_members (user_id, handle, real_name, bio, avatar_path, cover_path, verified_at, visibility, welcomed_at)
  values (u, 'rickyvapes', 'Ricky', $b$18 months and a vape. Ask me about my truck.$b$,
    '/assets/house/rickyvapes/avatar.webp', '/assets/house/rickyvapes/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('rickyvapes', 'house-rickyvapes', false, $j${"age": 44, "area": "Northeast Ohio", "look": "goatee, sunglasses on his head, black hoodie, always vaping", "voice": "smug, thinks he is smooth, winks a lot, harmless cringe", "crew": "creepy guys (Mike, 24 Dec 2026)"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

do $$
declare u uuid; mail text := 'garyonthemend@rm.invalid';
begin
  select id into u from auth.users where email = mail;
  if u is null then
    u := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
      email_change, email_change_token_new, email_change_token_current, phone_change, phone_change_token,
      reauthentication_token, email_change_confirm_status, is_sso_user, is_anonymous)
    values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', mail, '', now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('sub', u::text, 'email', mail, 'email_verified', true, 'phone_verified', false),
      now(), now(), '', '', '', '', '', '', '', '', 0, false, false);
    insert into auth.identities (id, user_id, provider, provider_id, identity_data, created_at, updated_at)
    values (gen_random_uuid(), u, 'email', u::text,
      jsonb_build_object('sub', u::text, 'email', mail, 'email_verified', false, 'phone_verified', false), now(), now());
  end if;
  insert into porch_greet (user_id, m_due, m_done, m_result, i_due, i_done, i_result, c_done, c_result)
  values (u, now(), now(), 'house account', now(), now(), 'house account', now(), 'house account')
  on conflict (user_id) do nothing;
  insert into porch_members (user_id, handle, real_name, bio, avatar_path, cover_path, verified_at, visibility, welcomed_at)
  values (u, 'garyonthemend', 'Gary', $b$Sweater vests and good intentions. Single.$b$,
    '/assets/house/garyonthemend/avatar.webp', '/assets/house/garyonthemend/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('garyonthemend', 'house-garyonthemend', false, $j${"age": 52, "area": "Central Ohio", "look": "comb-over, thick mustache, wire glasses, sweater vests", "voice": "way too eager, overly polite, always mentions he is single, harmless cringe", "crew": "creepy guys (Mike, 24 Dec 2026)"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

do $$
declare u uuid; mail text := 'tommyflexx@rm.invalid';
begin
  select id into u from auth.users where email = mail;
  if u is null then
    u := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
      email_change, email_change_token_new, email_change_token_current, phone_change, phone_change_token,
      reauthentication_token, email_change_confirm_status, is_sso_user, is_anonymous)
    values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', mail, '', now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('sub', u::text, 'email', mail, 'email_verified', true, 'phone_verified', false),
      now(), now(), '', '', '', '', '', '', '', '', 0, false, false);
    insert into auth.identities (id, user_id, provider, provider_id, identity_data, created_at, updated_at)
    values (gen_random_uuid(), u, 'email', u::text,
      jsonb_build_object('sub', u::text, 'email', mail, 'email_verified', false, 'phone_verified', false), now(), now());
  end if;
  insert into porch_greet (user_id, m_due, m_done, m_result, i_due, i_done, i_result, c_done, c_result)
  values (u, now(), now(), 'house account', now(), now(), 'house account', now(), 'house account')
  on conflict (user_id) do nothing;
  insert into porch_members (user_id, handle, real_name, bio, avatar_path, cover_path, verified_at, visibility, welcomed_at)
  values (u, 'tommyflexx', 'Tommy', $b$Gym. Meetings. Gains.$b$,
    '/assets/house/tommyflexx/avatar.webp', '/assets/house/tommyflexx/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('tommyflexx', 'house-tommyflexx', false, $j${"age": 38, "area": "Akron, Ohio", "look": "fade haircut, gold chain, tank tops, bathroom mirror flexes", "voice": "gym-bro, duck faces, calls everyone queen, harmless cringe", "crew": "creepy guys (Mike, 24 Dec 2026)"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

-- THEIR CHRISTMAS SELFIES on Jade's sober sisters post, one each, spread through the day.
-- They go into the same drip that is already running (porch_143), so nothing else to turn on.
-- Jade does not heart these.
with guys(handle, body, at) as (values
  ('rickyvapes',    $t$Is this where the sober sisters hang out? Asking for a friend 😏🎅$t$, timestamp '2026-12-24 10:35'),
  ('garyonthemend', $t$Merry Christmas ladies! I brought cookies 🍪 (single btw)$t$,          timestamp '2026-12-24 14:10'),
  ('tommyflexx',    $t$Queens 👑 who needs a spotter in 2027 💪🎄$t$,                         timestamp '2026-12-24 18:45')
)
insert into porch_xmas_drip(kind, user_id, body, due)
select 'comment', m.user_id,
       g.body || E'\n[pic:/assets/house/' || g.handle || '/posts/xmas26.webp]',
       (g.at + (random() * 20) * interval '1 minute') at time zone 'America/New_York'
from guys g join porch_members m on m.handle = g.handle
where not exists (select 1 from porch_xmas_drip d where d.user_id = m.user_id and d.kind = 'comment');

select m.handle, d.due at time zone 'America/New_York' as shows_up
from porch_xmas_drip d join porch_members m on m.user_id = d.user_id
where m.handle in ('rickyvapes','garyonthemend','tommyflexx') order by d.due;
