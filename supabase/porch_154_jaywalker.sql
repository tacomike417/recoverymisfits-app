-- porch_154: @jaywalker, the Fellowship of the Spirit's 10th account (25 Dec 2026, Mike).
-- Straight out of the Big Book's jaywalker story (p. 37): cast on his arm, head bandaged, crutch, leg in a cast.
-- Runs Jaywalker's Daily Big Book Study. Bio per Mike: "I'm finally starting to learn."
do $$
declare r record; u uuid; mail text;
begin
for r in select * from (values
  ('jaywalker', $n$Jaywalker$n$, $b$I'm finally starting to learn.

Part of the Fellowship of the Spirit.$b$, $x$The chronic relapser who finally got it. Got hit by every car on the street before he stopped stepping into traffic. Now he does what he's told, stays out of his own way, and runs Jaywalker's Daily Big Book Study like it's the Super Bowl.$x$, $l$young skeleton in a hoodie, bandaged head, arm cast in a sling, leg cast, crutch, big grin$l$)
) as t(handle, name, bio, long_bio, look) loop
  mail := r.handle || '@rm.invalid';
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
  values (u, r.handle, r.name, r.bio, '/assets/house/'||r.handle||'/avatar.webp', '/assets/house/'||r.handle||'/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
  insert into public.house_accounts (handle, account_id, branded, persona, source)
  values (r.handle, 'house-'||r.handle, false,
    jsonb_build_object('look', r.look, 'long_bio', r.long_bio, 'crew', 'Fellowship of the Spirit (Mike, 25 Dec 2026)',
      'rules', 'character, not the real person; real quotes only with a source; no posts until Mike says'),
    'Claude 25 Dec 2026')
  on conflict (handle) do update set persona = excluded.persona;
end loop;
end $$;
select handle, real_name, bio from porch_members where handle = 'jaywalker';
