-- porch_146_fellowship_of_the_spirit.sql (24 Dec 2026, Mike: "finish up all the pictures and all the profiles... get her done").
-- Nine Fellowship of the Spirit character accounts: profile pic, header, tagline + bio. NO posts yet (Mike: hold off on posts).
-- Art by ChatGPT in the Survival Pile skeleton style. Pictures live at /assets/house/<handle>/ (avatar, cover, posts/fun1-4).

do $$
declare u uuid; mail text := 'wildbill@rm.invalid';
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
  values (u, 'wildbill', $n$Wild Bill$n$, $b$From Wall Street to the folding chairs.

Slicked-back hair, a black suit, and a world-class talent for overthinking things. Likes his coffee strong, his fellowship stronger, and his sobriety one day at a time.

A Recovery Misfits character inspired by Bill Wilson.$b$,
    '/assets/house/wildbill/avatar.webp', '/assets/house/wildbill/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('wildbill', 'house-wildbill', false, $j${"look": "slicked-back gray hair, dark sunglasses, black suit and tie (our reels Bill)", "crew": "Fellowship of the Spirit (Mike, 24 Dec 2026)", "rules": "character, not the real person; real quotes only with a source; no posts until Mike says"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

do $$
declare u uuid; mail text := 'doc@rm.invalid';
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
  values (u, 'doc', $n$Doc$n$, $b$Steady hands. Big heart. Akron roots.

Akron's favorite skeleton in a cream suit. He's an old-school surgeon who's just as comfortable operating a coffee pot as an operating room.

A Recovery Misfits character inspired by Dr. Bob Smith.$b$,
    '/assets/house/doc/avatar.webp', '/assets/house/doc/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('doc', 'house-doc', false, $j${"look": "bald, round dark glasses, cream suit, black tie, big grin (our reels Bob)", "crew": "Fellowship of the Spirit (Mike, 24 Dec 2026)", "rules": "character, not the real person; real quotes only with a source; no posts until Mike says"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

do $$
declare u uuid; mail text := 'ebster@rm.invalid';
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
  values (u, 'ebster', $n$Ebster$n$, $b$The old drinking buddy who showed up with hope.

Dapper suit, fancy pocket square, and a wonderfully imperfect recovery story. A reminder that you don't have to have your whole damn life figured out to help somebody else.

A Recovery Misfits character inspired by Ebby Thacher.$b$,
    '/assets/house/ebster/avatar.webp', '/assets/house/ebster/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('ebster', 'house-ebster', false, $j${"look": "dark parted hair, brown three-piece suit, pocket square", "crew": "Fellowship of the Spirit (Mike, 24 Dec 2026)", "rules": "character, not the real person; real quotes only with a source; no posts until Mike says"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

do $$
declare u uuid; mail text := 'silky@rm.invalid';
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
  values (u, 'silky', $n$Silky$n$, $b$Little doctor. Big heart for drunks.

White coat, gentle smile, and absolutely no interest in writing anybody off. He sees a person worth helping underneath all the wreckage.

A Recovery Misfits character inspired by Dr. William Silkworth.$b$,
    '/assets/house/silky/avatar.webp', '/assets/house/silky/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('silky', 'house-silky', false, $j${"look": "small, white hair, round glasses, white doctor coat", "crew": "Fellowship of the Spirit (Mike, 24 Dec 2026)", "rules": "character, not the real person; real quotes only with a source; no posts until Mike says"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

do $$
declare u uuid; mail text := 'iggy@rm.invalid';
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
  values (u, 'iggy', $n$Iggy$n$, $b$Coffee, kindness and no lost causes.

A tiny nun with a bottomless coffee mug and a heart bigger than Akron. Everybody gets a little dignity, a little kindness, and probably another refill.

A Recovery Misfits character inspired by Sister Ignatia.$b$,
    '/assets/house/iggy/avatar.webp', '/assets/house/iggy/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('iggy', 'house-iggy', false, $j${"look": "tiny nun, wire glasses, black habit, white wimple, heart coffee mug", "crew": "Fellowship of the Spirit (Mike, 24 Dec 2026)", "rules": "character, not the real person; real quotes only with a source; no posts until Mike says"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

do $$
declare u uuid; mail text := 'aa3@rm.invalid';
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
  values (u, 'aa3', $n$AA #3$n$, $b$Proof there's always room for one more.

Started in a hospital bed and ended up with a whole new bunch of friends. A reminder that the next person through the door might be part of something bigger than any of us realize.

A Recovery Misfits character inspired by Bill Dotson.$b$,
    '/assets/house/aa3/avatar.webp', '/assets/house/aa3/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('aa3', 'house-aa3', false, $j${"look": "1930s Akron lawyer, thinning dark hair, three-piece suit", "crew": "Fellowship of the Spirit (Mike, 24 Dec 2026)", "rules": "character, not the real person; real quotes only with a source; no posts until Mike says"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

do $$
declare u uuid; mail text := 'wwjcd@rm.invalid';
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
  values (u, 'wwjcd', $n$WWJ&CD$n$, $b$Two guys. One Big Book. A whole lot of bookmarks.

Two Misfits who can turn one paragraph into an entire Saturday afternoon. Bring your Big Book, bring your highlighter, and for God's sake, bring coffee.

A Recovery Misfits duo inspired by Joe McQuany and Charlie Parmley.$b$,
    '/assets/house/wwjcd/avatar.webp', '/assets/house/wwjcd/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('wwjcd', 'house-wwjcd', false, $j${"look": "Joe: glasses, plaid shirt; Charlie: gray hair, blue work shirt; both with worn Big Books", "crew": "Fellowship of the Spirit (Mike, 24 Dec 2026)", "rules": "character, not the real person; real quotes only with a source; no posts until Mike says"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

do $$
declare u uuid; mail text := 'godsquad@rm.invalid';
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
  values (u, 'godsquad', $n$GodSquad$n$, $b$God's got this. Coffee's on.

The ridiculously cheerful Misfit in the red hoodie who shows up when life gets sideways. Whatever your understanding of a Higher Power, there's always a little room for hope around here.

An original Recovery Misfits character.$b$,
    '/assets/house/godsquad/avatar.webp', '/assets/house/godsquad/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('godsquad', 'house-godsquad', false, $j${"look": "red hoodie, backwards cap, golden sunburst", "crew": "Fellowship of the Spirit (Mike, 24 Dec 2026)", "rules": "character, not the real person; real quotes only with a source; no posts until Mike says"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

do $$
declare u uuid; mail text := 'lois@rm.invalid';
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
  values (u, 'lois', $n$Lois$n$, $b$I remember this shit better than they do

Pearls, a red cardigan, a sharp wit, and a life of her very own. She's here for the folks who love somebody in recovery and have their own damn recovery to worry about.

A Recovery Misfits character inspired by Lois Wilson.$b$,
    '/assets/house/lois/avatar.webp', '/assets/house/lois/cover.webp', now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
end $$;
insert into public.house_accounts (handle, account_id, branded, persona, source)
values ('lois', 'house-lois', false, $j${"look": "wavy gray hair, cat-eye glasses, red cardigan, pearls", "crew": "Fellowship of the Spirit (Mike, 24 Dec 2026)", "rules": "character, not the real person; real quotes only with a source; no posts until Mike says"}$j$::jsonb, 'Claude 24 Dec 2026')
on conflict (handle) do update set persona = excluded.persona;

select handle, real_name, left(bio, 50) as bio_start from porch_members where handle in ('wildbill','doc','ebster','silky','iggy','aa3','wwjcd','godsquad','lois') order by handle;