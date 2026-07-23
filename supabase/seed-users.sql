-- AGRIVISION — seed login users (Supabase SQL Editor)
-- Run AFTER schema.sql
--
-- Credentials (change after demo):
--   admin@agrivision.test    / AgriVision2026!  → super_admin
--   staff@agrivision.test    / AgriVision2026!  → staff
--   manager@agrivision.test  / AgriVision2026!  → business_management
--
-- If login fails with "Database error querying schema", run fix-auth-login.sql

create extension if not exists "pgcrypto";

delete from auth.identities
where user_id in (
  select id from auth.users where email like '%@agrivision.test'
);

delete from public.profiles
where id in (select id from auth.users where email like '%@agrivision.test');

delete from auth.users where email like '%@agrivision.test';

create or replace function public._agrivision_seed_user(
  p_id uuid,
  p_email text,
  p_full_name text,
  p_role public.user_role,
  p_password text default 'AgriVision2026!'
)
returns void
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
begin
  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    email_change_token_current,
    phone_change,
    phone_change_token,
    reauthentication_token,
    raw_app_meta_data,
    raw_user_meta_data,
    is_sso_user,
    is_anonymous,
    created_at,
    updated_at
  ) values (
    p_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    p_email,
    crypt(p_password, gen_salt('bf')),
    now(),
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    jsonb_build_object('full_name', p_full_name, 'role', p_role::text),
    false,
    false,
    now(),
    now()
  );

  insert into auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) values (
    p_id,
    p_id,
    p_email,
    jsonb_build_object(
      'sub', p_id::text,
      'email', p_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    now(),
    now(),
    now()
  );

  insert into public.profiles (id, full_name, role)
  values (p_id, p_full_name, p_role)
  on conflict (id) do update
    set full_name = excluded.full_name,
        role = excluded.role;
end;
$$;

select public._agrivision_seed_user(
  'a1111111-1111-4111-8111-111111111111'::uuid,
  'admin@agrivision.test',
  'AgriVision Owner',
  'super_admin'::public.user_role
);

select public._agrivision_seed_user(
  'a2222222-2222-4222-8222-222222222222'::uuid,
  'staff@agrivision.test',
  'AgriVision Staff',
  'staff'::public.user_role
);

select public._agrivision_seed_user(
  'a3333333-3333-4333-8333-333333333333'::uuid,
  'manager@agrivision.test',
  'Business Management',
  'business_management'::public.user_role
);

drop function public._agrivision_seed_user(uuid, text, text, public.user_role, text);

select u.email, p.full_name, p.role
from auth.users u
join public.profiles p on p.id = u.id
where u.email like '%@agrivision.test'
order by u.email;
