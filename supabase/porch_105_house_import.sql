-- porch_105_house_import.sql  (RECORD ONLY - already applied live 14 Dec 2026)
-- ChatGPT house-account import from Downloads:
--   5 regular accounts: bigd419, jayandkayla, jeremyexe, missbehavin, respawn92 (290 posts queued Dec 17 2026 - May 2027)
--   40 quiet accounts  (source 'chatgpt zip 14 Dec 2026 (quiet 40)', 88 posts queued Dec 18 2026 - Apr 30 2027)
-- "Fictional editorial" labels stripped from bios and posts (Mike: "Strip it, like the others").
-- All treated like other house accounts (reels, buzz, front page, crawlable profiles).
-- Queue rows carry note 'Loaded 14 Dec 2026' and ext_id 'house-<handle>-NNNN'.

CREATE OR REPLACE FUNCTION public.porch_house_make(p_handle text, p_name text, p_bio text, p_avatar text, p_cover text, p_persona jsonb, p_source text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare u uuid; mail text := p_handle || '@rm.invalid';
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
  values (u, p_handle, p_name, nullif(p_bio, ''), p_avatar, p_cover, now(), 'public', now())
  on conflict (user_id) do update set real_name = excluded.real_name, bio = excluded.bio,
    avatar_path = excluded.avatar_path, cover_path = excluded.cover_path, visibility = 'public';
  insert into house_accounts (handle, account_id, branded, persona, source)
  values (p_handle, 'house-' || p_handle, false, p_persona, p_source)
  on conflict (handle) do update set persona = excluded.persona, source = excluded.source;
  return u;
end $function$;

revoke execute on function public.porch_house_make(text,text,text,text,text,jsonb,text) from public, anon, authenticated;
