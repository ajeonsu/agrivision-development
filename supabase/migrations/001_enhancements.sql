-- ============================================================
-- AgriVision Enhancement Migration 001
-- Run this in Supabase SQL Editor AFTER the base schema.sql
-- This is ADDITIVE — no tables or columns are dropped.
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Enhance drying_schedules table
-- ─────────────────────────────────────────────────────────────
-- Add renter name (the person who rented the dryer slot)
ALTER TABLE public.drying_schedules
  ADD COLUMN IF NOT EXISTS renter_name text;

-- For solar dryers: track whether renter took Full / Half-A / Half-B
ALTER TABLE public.drying_schedules
  ADD COLUMN IF NOT EXISTS solar_slot text
    CHECK (solar_slot IS NULL OR solar_slot IN ('full', 'half_a', 'half_b'));

-- For dryer log: moisture content at start
ALTER TABLE public.drying_schedules
  ADD COLUMN IF NOT EXISTS moisture_before numeric(5, 2)
    CHECK (moisture_before IS NULL OR (moisture_before >= 0 AND moisture_before <= 100));

-- For dryer log: moisture content target at end
ALTER TABLE public.drying_schedules
  ADD COLUMN IF NOT EXISTS moisture_after numeric(5, 2)
    CHECK (moisture_after IS NULL OR (moisture_after >= 0 AND moisture_after <= 100));

-- ─────────────────────────────────────────────────────────────
-- 2. Create drying_logs table
-- Persists the manual dryer monitoring logs (loading & unloading)
-- Each record = one drying session on a specific dryer unit
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.drying_logs (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  dryer_unit      text        NOT NULL,
  drying_method   public.drying_method NOT NULL,
  renter_name     text        NOT NULL,
  -- solar-specific: which half of the pavement
  solar_slot      text        CHECK (solar_slot IS NULL OR solar_slot IN ('full', 'half_a', 'half_b')),
  bags_count      integer     CHECK (bags_count IS NULL OR bags_count >= 0),
  moisture_before numeric(5, 2) NOT NULL CHECK (moisture_before >= 0 AND moisture_before <= 100),
  moisture_after  numeric(5, 2) CHECK (moisture_after IS NULL OR (moisture_after >= 0 AND moisture_after <= 100)),
  time_start      time        NOT NULL,
  time_end        time,
  log_date        date        NOT NULL DEFAULT current_date,
  -- actual duration in hours (computed after unloading)
  actual_hours    numeric(6, 2) CHECK (actual_hours IS NULL OR actual_hours >= 0),
  status          public.drying_status NOT NULL DEFAULT 'in_progress',
  notes           text,
  schedule_id     uuid        REFERENCES public.drying_schedules(id) ON DELETE SET NULL,
  created_by      uuid        REFERENCES public.profiles(id),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_drying_logs_date         ON public.drying_logs (log_date);
CREATE INDEX IF NOT EXISTS idx_drying_logs_dryer_unit   ON public.drying_logs (dryer_unit);
CREATE INDEX IF NOT EXISTS idx_drying_logs_method       ON public.drying_logs (drying_method);

-- ─────────────────────────────────────────────────────────────
-- 3. Create business_trucks table
-- Tracks company-owned trucks (not customer/farmer trucks)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.business_trucks (
  id            uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  plate_number  text    NOT NULL UNIQUE,
  truck_name    text    NOT NULL,
  truck_type    text    NOT NULL CHECK (truck_type IN ('elf', 'forward', 'ten_wheeler', 'custom')),
  capacity_bags integer CHECK (capacity_bags IS NULL OR capacity_bags >= 0),
  is_active     boolean NOT NULL DEFAULT true,
  notes         text,
  created_by    uuid    REFERENCES public.profiles(id),
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────────────────────
-- 4. Create maintenance_logs table
-- Tracks maintenance records for: machines, workers, trucks
-- resource_type: 'machine' | 'worker' | 'truck'
-- resource_ref: dryer unit name (e.g. "Mechanical Dryer #1") OR worker_id OR truck plate
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.maintenance_logs (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_type   text        NOT NULL CHECK (resource_type IN ('machine', 'worker', 'truck')),
  -- For machines: e.g. "Mechanical Dryer #1"
  -- For workers: the worker uuid (stored as text)
  -- For trucks: the truck uuid
  resource_ref    text        NOT NULL,
  resource_name   text        NOT NULL,  -- human-readable label always stored
  maintenance_date date       NOT NULL DEFAULT current_date,
  description     text        NOT NULL,
  cost            numeric(12, 2) DEFAULT 0 CHECK (cost >= 0),
  status_before   text        CHECK (status_before IS NULL OR status_before IN ('active', 'under_maintenance', 'inactive', 'on_leave')),
  status_after    text        CHECK (status_after IS NULL OR status_after IN ('active', 'under_maintenance', 'inactive', 'on_leave')),
  performed_by    text,       -- name of person who performed maintenance
  -- links to operational_costs for bookkeeping
  cost_entry_id   uuid        REFERENCES public.operational_costs(id) ON DELETE SET NULL,
  created_by      uuid        REFERENCES public.profiles(id),
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_maintenance_logs_resource ON public.maintenance_logs (resource_type, resource_ref);
CREATE INDEX IF NOT EXISTS idx_maintenance_logs_date     ON public.maintenance_logs (maintenance_date);

-- ─────────────────────────────────────────────────────────────
-- 5. Add status column to workers (for maintenance tracking)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE public.workers
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'on_leave', 'inactive'));

-- ─────────────────────────────────────────────────────────────
-- 6. Enable RLS on all new tables
-- ─────────────────────────────────────────────────────────────
ALTER TABLE public.drying_logs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_trucks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_logs ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────────────────────
-- 7. RLS Policies — drying_logs
-- All authenticated users can read; only staff/admin can write
-- ─────────────────────────────────────────────────────────────
CREATE POLICY "authenticated read drying logs"
  ON public.drying_logs FOR SELECT TO authenticated USING (true);

CREATE POLICY "staff manage drying logs"
  ON public.drying_logs FOR ALL TO authenticated
  USING (public.current_user_role() IN ('super_admin', 'staff'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'staff'));

-- ─────────────────────────────────────────────────────────────
-- 8. RLS Policies — business_trucks
-- All authenticated users can read; only admin can write
-- ─────────────────────────────────────────────────────────────
CREATE POLICY "authenticated read trucks"
  ON public.business_trucks FOR SELECT TO authenticated USING (true);

CREATE POLICY "admin manage trucks"
  ON public.business_trucks FOR ALL TO authenticated
  USING (public.current_user_role() IN ('super_admin', 'staff'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'staff'));

-- ─────────────────────────────────────────────────────────────
-- 9. RLS Policies — maintenance_logs
-- All authenticated users can read; only staff/admin can write
-- ─────────────────────────────────────────────────────────────
CREATE POLICY "authenticated read maintenance logs"
  ON public.maintenance_logs FOR SELECT TO authenticated USING (true);

CREATE POLICY "staff manage maintenance logs"
  ON public.maintenance_logs FOR ALL TO authenticated
  USING (public.current_user_role() IN ('super_admin', 'staff'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'staff'));

-- ─────────────────────────────────────────────────────────────
-- 10. Auto-update updated_at on drying_logs
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_drying_logs_updated_at
  BEFORE UPDATE ON public.drying_logs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─────────────────────────────────────────────────────────────
-- 11. Seed 3 initial business trucks for the client
-- ─────────────────────────────────────────────────────────────
-- (Comment out if you want to add them manually via the UI)
-- INSERT INTO public.business_trucks (plate_number, truck_name, truck_type, capacity_bags)
-- VALUES
--   ('TRUCK-001', 'Elf Truck 1',       'elf',        150),
--   ('TRUCK-002', 'Forward Truck 1',   'forward',    250),
--   ('TRUCK-003', '10-Wheeler Truck 1','ten_wheeler', 500);

-- ============================================================
-- END OF MIGRATION 001
-- ============================================================
