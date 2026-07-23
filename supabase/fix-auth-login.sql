-- Run this in Supabase SQL Editor if login shows:
-- "Database error querying schema"
-- (common after SQL-seeded auth.users rows)

update auth.users
set
  confirmation_token = coalesce(confirmation_token, ''),
  recovery_token = coalesce(recovery_token, ''),
  email_change_token_new = coalesce(email_change_token_new, ''),
  email_change = coalesce(email_change, ''),
  email_change_token_current = coalesce(email_change_token_current, ''),
  phone_change = coalesce(phone_change, ''),
  phone_change_token = coalesce(phone_change_token, ''),
  reauthentication_token = coalesce(reauthentication_token, ''),
  is_sso_user = coalesce(is_sso_user, false),
  is_anonymous = coalesce(is_anonymous, false)
where email like '%@agrivision.test';

-- Ensure identity rows match email provider format
update auth.identities i
set
  identity_data = jsonb_build_object(
    'sub', i.user_id::text,
    'email', u.email,
    'email_verified', true,
    'phone_verified', false
  ),
  provider_id = u.email
from auth.users u
where i.user_id = u.id
  and u.email like '%@agrivision.test'
  and i.provider = 'email';

select u.email, u.email_confirmed_at is not null as confirmed
from auth.users u
where u.email like '%@agrivision.test';
