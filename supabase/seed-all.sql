-- AGRIVISION — full seed (Supabase SQL Editor)
-- Based on: seed-users.sql + fix-auth-login.sql + seed-dummy-data.sql
-- Prerequisite: schema.sql already ran successfully
--
-- Login after this script:
--   admin@agrivision.test    / AgriVision2026!  → super_admin
--   staff@agrivision.test    / AgriVision2026!  → staff
--   manager@agrivision.test  / AgriVision2026!  → business_management

-- =============================================================================
-- 1) USERS (from seed-users.sql)
-- =============================================================================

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

-- =============================================================================
-- 2) AUTH FIX (from fix-auth-login.sql)
-- =============================================================================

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

-- =============================================================================
-- 3) DEMO DATA (from seed-dummy-data.sql)
-- =============================================================================

do $$
declare
  v_staff uuid := 'a2222222-2222-4222-8222-222222222222';
  v_admin uuid := 'a1111111-1111-4111-8111-111111111111';
  v_creator uuid;
  v_batch1 uuid := 'b1111111-1111-4111-8111-111111111111';
  v_batch2 uuid := 'b2222222-2222-4222-8222-222222222222';
  v_batch3 uuid := 'b3333333-3333-4333-8333-333333333333';
  v_worker1 uuid := 'c1111111-1111-4111-8111-111111111111';
  v_worker2 uuid := 'c2222222-2222-4222-8222-222222222222';
  v_worker3 uuid := 'c3333333-3333-4333-8333-333333333333';
begin
  select coalesce(
    (select id from public.profiles where id = v_staff),
    (select id from public.profiles order by created_at limit 1)
  ) into v_creator;

  delete from public.operational_costs
  where batch_id in (select id from public.palay_batches where batch_code like 'DEMO-2026-%');

  delete from public.transactions
  where batch_id in (select id from public.palay_batches where batch_code like 'DEMO-2026-%');

  delete from public.drying_schedules
  where batch_id in (select id from public.palay_batches where batch_code like 'DEMO-2026-%')
     or notes ilike '%DEMO%';

  delete from public.haul_schedules
  where batch_id in (select id from public.palay_batches where batch_code like 'DEMO-2026-%')
     or notes ilike '%DEMO%'
     or notes ilike '%[service:%';

  delete from public.procurement
  where batch_id in (select id from public.palay_batches where batch_code like 'DEMO-2026-%');

  delete from public.palay_batches where batch_code like 'DEMO-2026-%';

  delete from public.workers where full_name like 'DEMO %';

  insert into public.workers (id, full_name, contact, job_title, is_active) values
    (v_worker1, 'DEMO Juan Dela Cruz', '09171234567', 'Drying operator', true),
    (v_worker2, 'DEMO Maria Santos', '09189876543', 'Warehouse staff', true),
    (v_worker3, 'DEMO Pedro Reyes', '09201112233', 'Driver', true);

  insert into public.palay_batches (id, batch_code, season, variety, status, notes) values
    (v_batch1, 'DEMO-2026-001', '2026 dry season', 'RC 222', 'drying', 'Demo batch — farmer cluster A'),
    (v_batch2, 'DEMO-2026-002', '2026 dry season', 'NSIC Rc 480', 'storage', 'Demo batch — high moisture intake'),
    (v_batch3, 'DEMO-2026-003', '2026 wet season', 'PSB Rc 82', 'selling', 'Demo batch — ready for milling buyer');

  insert into public.procurement (
    batch_id, farmer_name, farmer_contact, agent_name, variety,
    weight_kg, moisture_percent, price_per_kg, season, procured_at, notes, created_by
  ) values
    (v_batch1, 'Roberto Mangubat', '09171110001', 'Agent Lim', 'RC 222',
     1250.00, 22.5, 19.50, '2026 dry season', '2026-01-15', 'Demo procurement', v_creator),
    (v_batch1, 'Elena Bautista', '09171110002', null, 'RC 222',
     980.50, 24.0, 19.25, '2026 dry season', '2026-01-18', 'Demo procurement', v_creator),
    (v_batch2, 'Carlos Ventura', '09171110003', 'Agent Sy', 'NSIC Rc 480',
     2100.00, 26.8, 18.75, '2026 dry season', '2026-02-05', 'Demo procurement', v_creator),
    (v_batch3, 'Lourdes Fausto', '09171110004', null, 'PSB Rc 82',
     875.00, 21.0, 20.00, '2026 wet season', '2026-03-10', 'Demo procurement', v_creator),
    (v_batch3, 'Miguel Agustin', '09171110005', 'Agent Tan', 'PSB Rc 82',
     1540.25, 23.2, 19.80, '2026 wet season', '2026-04-02', 'Demo procurement', v_creator);

  insert into public.drying_schedules (
    batch_id, scheduled_date, time_slot_start, time_slot_end,
    drying_method, dryer_unit, status, notes, created_by
  ) values
    (v_batch1, '2026-01-20', '08:00', '12:00', 'mechanical', 'dryer-1', 'completed',
     'Demo schedule', v_creator),
    (v_batch1, '2026-01-21', '13:00', '17:00', 'mechanical', 'dryer-1', 'completed',
     'Demo schedule', v_creator),
    (v_batch2, '2026-02-08', '07:00', '11:00', 'solar', 'solar-pad-1', 'completed',
     'Demo solar drying', v_creator),
    (v_batch2, '2026-02-12', '08:00', '12:00', 'mechanical', 'dryer-2', 'scheduled',
     'Follow-up mechanical pass', v_creator),
    (v_batch3, '2026-03-15', '09:00', '13:00', 'mechanical', 'dryer-1', 'completed',
     'Demo schedule', v_creator);

  insert into public.transactions (
    batch_id, transaction_type, drying_method, bags, weight_kg,
    moisture_before, moisture_after, drying_cost, season, transaction_date, notes, created_by
  ) values
    (v_batch1, 'drying', 'mechanical', 50, 1250.00, 22.5, 14.0, 8750.00,
     '2026 dry season', '2026-01-20', 'Demo drying tx', v_creator),
    (v_batch1, 'drying', 'mechanical', 39, 980.50, 24.0, 13.5, 6860.00,
     '2026 dry season', '2026-01-21', 'Demo drying tx', v_creator),
    (v_batch2, 'drying', 'solar', 84, 2100.00, 26.8, 15.2, 4200.00,
     '2026 dry season', '2026-02-08', 'Demo solar drying tx', v_creator),
    (v_batch3, 'drying', 'mechanical', 35, 875.00, 21.0, 13.8, 6125.00,
     '2026 wet season', '2026-03-15', 'Demo drying tx', v_creator);

  insert into public.transactions (
    batch_id, transaction_type, buyer_name, buyer_contact,
    weight_kg, unit_price, sale_amount, season, transaction_date, notes, created_by
  ) values
    (v_batch3, 'sale', 'San Jose Rice Mill', '044-1234567',
     500.00, 24.50, 12250.00, '2026 wet season', '2026-04-20', 'Demo sale', v_creator),
    (v_batch3, 'sale', 'Muñoz Trading Co.', '044-7654321',
     375.00, 24.00, 9000.00, '2026 wet season', '2026-05-05', 'Demo sale', v_creator);

  insert into public.operational_costs (
    category, amount, description, cost_date, batch_id, worker_id, created_by
  ) values
    ('labor', 3500.00, 'DEMO drying shift wages', '2026-01-20', v_batch1, v_worker1, v_creator),
    ('diesel', 4200.00, 'DEMO dryer fuel', '2026-01-20', v_batch1, null, v_creator),
    ('maintenance', 1850.00, 'DEMO conveyor belt repair', '2026-02-01', null, null, v_creator),
    ('transportation', 2800.00, 'DEMO haul from Barangay Rizal', '2026-02-06', v_batch2, v_worker3, v_creator),
    ('electric', 1650.00, 'DEMO mechanical dryer power', '2026-03-15', v_batch3, null, v_creator),
    ('labor', 2400.00, 'DEMO sorting and bagging', '2026-04-18', v_batch3, v_worker2, v_creator);

  insert into public.haul_schedules (
    batch_id, scheduled_date, time_slot_start, time_slot_end,
    vehicle_unit, pickup_location, delivery_location, status, notes, created_by
  ) values
    (v_batch2, '2026-02-06', '06:00', '09:00', 'truck-1',
     'Barangay Rizal, Muñoz', 'RS Almuete warehouse', 'completed',
     'DEMO haul', v_creator),
    (v_batch3, '2026-04-15', '07:00', '10:00', 'truck-2',
     'Warehouse', 'San Jose Rice Mill', 'completed',
     'DEMO delivery for sale', v_creator),
    (v_batch1, '2026-05-10', '08:00', '11:00', 'truck-1',
     'Warehouse', 'Local buyer pickup', 'scheduled',
     'DEMO upcoming haul', v_creator);

  insert into public.drying_schedules (
    batch_id, scheduled_date, time_slot_start, time_slot_end,
    drying_method, dryer_unit, status, notes, created_by
  ) values
    (v_batch1, '2026-05-10', '06:00', '18:00', 'mechanical', 'Mechanical Dryer #1', 'in_progress',
     'DEMO-2026-001 · aligns with batch drying status', v_creator);

  insert into public.drying_schedules (
    batch_id, scheduled_date, time_slot_start, time_slot_end,
    drying_method, dryer_unit, status, notes, created_by
  ) values
    (v_batch1, current_date, '06:00', '18:00', 'mechanical', 'Mechanical Dryer #1', 'in_progress',
     'DEMO-2026-001 · 2,500 kg · Juan Dela Cruz', v_creator),
    (v_batch2, current_date, '06:00', '18:00', 'mechanical', 'Mechanical Dryer #2', 'in_progress',
     'DEMO-2026-002 · 3,200 kg · Pedro Reyes', v_creator),
    (v_batch3, current_date, '07:00', '16:00', 'solar', 'Solar Drying Area A', 'in_progress',
     'DEMO-2026-003 · 1,800 kg · Maria Santos', v_creator);

  insert into public.haul_schedules (
    batch_id, scheduled_date, time_slot_start, time_slot_end,
    vehicle_unit, pickup_location, delivery_location, status, notes, created_by
  ) values
    (v_batch2, current_date, '05:00', '09:00', 'Truck #1 (Isuzu)',
     'Brgy. San Jose', 'RS Almuete warehouse', 'completed',
     'DEMO Driver: Miguel Torres - Pickup - 2 trips', v_creator),
    (v_batch3, current_date, '10:00', '14:00', 'Truck #2 (Mitsubishi)',
     'Warehouse', 'NFA Warehouse', 'scheduled',
     '[service:delivery] Driver: Carlos Ramos - Deliver 5,000 kg', v_creator),
    (v_batch1, current_date, '08:00', '17:00', 'Labor Team A (4 pax)',
     'Drying area', null, 'in_progress',
     '[service:worker] Loading/unloading + drying ops', v_creator);

end $$;

-- =============================================================================
-- 4) VERIFY
-- =============================================================================

select u.email, p.full_name, p.role
from auth.users u
join public.profiles p on p.id = u.id
where u.email like '%@agrivision.test'
order by u.email;

select 'palay_batches' as entity, count(*) as rows from public.palay_batches where batch_code like 'DEMO-2026-%'
union all
select 'procurement', count(*) from public.procurement p
  join public.palay_batches b on b.id = p.batch_id where b.batch_code like 'DEMO-2026-%'
union all
select 'drying_schedules', count(*) from public.drying_schedules s
  join public.palay_batches b on b.id = s.batch_id where b.batch_code like 'DEMO-2026-%'
union all
select 'transactions', count(*) from public.transactions t
  join public.palay_batches b on b.id = t.batch_id where b.batch_code like 'DEMO-2026-%'
union all
select 'operational_costs', count(*) from public.operational_costs c
  join public.palay_batches b on b.id = c.batch_id where b.batch_code like 'DEMO-2026-%'
union all
select 'haul_schedules', count(*) from public.haul_schedules h
  join public.palay_batches b on b.id = h.batch_id where b.batch_code like 'DEMO-2026-%'
union all
select 'workers (demo)', count(*) from public.workers where full_name like 'DEMO %';
