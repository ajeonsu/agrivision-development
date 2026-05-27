-- Quick fix: demo schedules for TODAY (Supabase SQL Editor)
-- Run after seed-dummy-data.sql if Scheduling shows 0 on today's date.

do $$
declare
  v_creator uuid;
  v_b1 uuid;
  v_b2 uuid;
  v_b3 uuid;
begin
  select id into v_b1 from public.palay_batches where batch_code = 'DEMO-2026-001';
  select id into v_b2 from public.palay_batches where batch_code = 'DEMO-2026-002';
  select id into v_b3 from public.palay_batches where batch_code = 'DEMO-2026-003';

  if v_b1 is null then
    raise exception 'Run seed-dummy-data.sql first.';
  end if;

  select coalesce(
    (select id from public.profiles limit 1),
    v_b1
  ) into v_creator;

  delete from public.drying_schedules
  where scheduled_date = current_date and notes ilike '%DEMO%';
  delete from public.haul_schedules
  where scheduled_date = current_date
    and (notes ilike '%DEMO%' or notes ilike '%[service:%');

  insert into public.drying_schedules (
    batch_id, scheduled_date, time_slot_start, time_slot_end,
    drying_method, dryer_unit, status, notes, created_by
  ) values
    (v_b1, current_date, '06:00', '18:00', 'mechanical', 'Mechanical Dryer #1', 'in_progress',
     'DEMO · 2,500 kg · Juan Dela Cruz', v_creator),
    (v_b2, current_date, '06:00', '18:00', 'mechanical', 'Mechanical Dryer #2', 'in_progress',
     'DEMO · 3,200 kg · Pedro Reyes', v_creator),
    (v_b3, current_date, '07:00', '16:00', 'solar', 'Solar Drying Area A', 'in_progress',
     'DEMO · 1,800 kg · Maria Santos', v_creator);

  insert into public.haul_schedules (
    batch_id, scheduled_date, time_slot_start, time_slot_end,
    vehicle_unit, pickup_location, delivery_location, status, notes, created_by
  ) values
    (v_b2, current_date, '05:00', '09:00', 'Truck #1 (Isuzu)',
     'Brgy. San Jose', 'Warehouse', 'completed', 'DEMO hauling · Miguel Torres', v_creator),
    (v_b3, current_date, '10:00', '14:00', 'Truck #2 (Mitsubishi)',
     'Warehouse', 'NFA Warehouse', 'scheduled', '[service:delivery] Carlos Ramos · 5,000 kg', v_creator),
    (v_b1, current_date, '08:00', '17:00', 'Labor Team A (4 pax)',
     'Drying area', null, 'in_progress', '[service:worker] Loading + drying ops', v_creator);
end $$;

select 'drying_today' as kind, count(*) from public.drying_schedules where scheduled_date = current_date
union all
select 'haul_today', count(*) from public.haul_schedules where scheduled_date = current_date;
