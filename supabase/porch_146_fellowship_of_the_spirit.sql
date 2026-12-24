-- porch_146 Fellowship of the Spirit: 9 character accounts, profile pic + header + bio (bios max 160 chars: tagline + inspired-by line; full bios saved in house_accounts.persona.long_bio). No posts.
do $$
declare r record; u uuid; mail text;
begin
for r in select * from (values
  ('wildbill', $n$Wild Bill$n$, $b$From Wall Street to the folding chairs.
A Recovery Misfits character inspired by Bill Wilson.$b$, $x$Slicked-back hair, a black suit, and a world-class talent for overthinking things. Likes his coffee strong, his fellowship stronger, and his sobriety one day at a time.$x$, $l$slicked-back gray hair, dark sunglasses, black suit and tie (our reels Bill)$l$),
  ('doc', $n$Doc$n$, $b$Steady hands. Big heart. Akron roots.
A Recovery Misfits character inspired by Dr. Bob Smith.$b$, $x$Akron's favorite skeleton in a cream suit. He's an old-school surgeon who's just as comfortable operating a coffee pot as an operating room.$x$, $l$bald, round dark glasses, cream suit, black tie, big grin (our reels Bob)$l$),
  ('ebster', $n$Ebster$n$, $b$The old drinking buddy who showed up with hope.
A Recovery Misfits character inspired by Ebby Thacher.$b$, $x$Dapper suit, fancy pocket square, and a wonderfully imperfect recovery story. A reminder that you don't have to have your whole damn life figured out to help somebody else.$x$, $l$dark parted hair, brown three-piece suit, pocket square$l$),
  ('silky', $n$Silky$n$, $b$Little doctor. Big heart for drunks.
A Recovery Misfits character inspired by Dr. William Silkworth.$b$, $x$White coat, gentle smile, and absolutely no interest in writing anybody off. He sees a person worth helping underneath all the wreckage.$x$, $l$small, white hair, round glasses, white doctor coat$l$),
  ('iggy', $n$Iggy$n$, $b$Coffee, kindness and no lost causes.
A Recovery Misfits character inspired by Sister Ignatia.$b$, $x$A tiny nun with a bottomless coffee mug and a heart bigger than Akron. Everybody gets a little dignity, a little kindness, and probably another refill.$x$, $l$tiny nun, wire glasses, black habit, white wimple, heart coffee mug$l$),
  ('aa3', $n$AA #3$n$, $b$Proof there's always room for one more.
A Recovery Misfits character inspired by Bill Dotson.$b$, $x$Started in a hospital bed and ended up with a whole new bunch of friends. A reminder that the next person through the door might be part of something bigger than any of us realize.$x$, $l$1930s Akron lawyer, thinning dark hair, three-piece suit$l$),
  ('wwjcd', $n$WWJ&CD$n$, $b$Two guys. One Big Book. A whole lot of bookmarks.
A Recovery Misfits duo inspired by Joe McQuany and Charlie Parmley.$b$, $x$Two Misfits who can turn one paragraph into an entire Saturday afternoon. Bring your Big Book, bring your highlighter, and for God's sake, bring coffee.$x$, $l$Joe: glasses, plaid shirt; Charlie: gray hair, blue work shirt; both with worn Big Books$l$),
  ('godsquad', $n$GodSquad$n$, $b$God's got this. Coffee's on.
An original Recovery Misfits character.$b$, $x$The ridiculously cheerful Misfit in the red hoodie who shows up when life gets sideways. Whatever your understanding of a Higher Power, there's always a little room for hope around here.$x$, $l$red hoodie, backwards cap, golden sunburst$l$),
  ('lois', $n$Lois$n$, $b$I remember this shit better than they do
A Recovery Misfits character inspired by Lois Wilson.$b$, $x$Pearls, a red cardigan, a sharp wit, and a life of her very own. She's here for the folks who love somebody in recovery and have their own damn recovery to worry about.$x$, $l$wavy gray hair, cat-eye glasses, red cardigan, pearls$l$)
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
    jsonb_build_object('look', r.look, 'long_bio', r.long_bio, 'crew', 'Fellowship of the Spirit (Mike, 24 Dec 2026)',
      'rules', 'character, not the real person; real quotes only with a source; no posts until Mike says'),
    'Claude 24 Dec 2026')
  on conflict (handle) do update set persona = excluded.persona;
end loop;
end $$;
select handle, real_name, left(bio, 45) as bio_start from porch_members
where handle in ('wildbill','doc','ebster','silky','iggy','aa3','wwjcd','godsquad','lois') order by handle;
