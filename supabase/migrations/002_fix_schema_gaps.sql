-- ============================================================
-- AgriVision Migration 002 — Fix Schema Gaps
-- Run in Supabase SQL Editor AFTER migration 001
-- This is ADDITIVE — no data is lost.
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- 1. procurement table — add bags, truck_plate, and is_sold columns
-- The Palay Buying form inserts bags and truck_plate, and createSale
-- marks a buying batch as sold (is_sold).
-- ─────────────────────────────────────────────────────────────
ALTER TABLE public.procurement
  ADD COLUMN IF NOT EXISTS bags integer DEFAULT 0;

ALTER TABLE public.procurement
  ADD COLUMN IF NOT EXISTS truck_plate text;

ALTER TABLE public.procurement
  ADD COLUMN IF NOT EXISTS is_sold boolean NOT NULL DEFAULT false;

-- ─────────────────────────────────────────────────────────────
-- 2. transactions table — add truck_plate and buying_id columns
-- createSale inserts these fields but they were missing from
-- the original schema.sql
-- ─────────────────────────────────────────────────────────────
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS truck_plate text;

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS buying_id uuid
    REFERENCES public.procurement(id) ON DELETE SET NULL;

-- Index for looking up all sales linked to a procurement
CREATE INDEX IF NOT EXISTS idx_transactions_buying_id
  ON public.transactions (buying_id)
  WHERE buying_id IS NOT NULL;

-- ─────────────────────────────────────────────────────────────
-- 3. Tighten old (incorrect) drying_logs / maintenance_logs
-- RLS policies from schema.sql (which used USING (true) without
-- the TO authenticated clause). Migration 001 already created
-- proper policies for the *new* tables it created. We drop the
-- old insecure policies only if they still exist.
-- ─────────────────────────────────────────────────────────────
DO $$
BEGIN
  -- Drop old permissive policy if it still exists
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename   = 'drying_logs'
      AND policyname  = 'Allow authenticated read/write on drying_logs'
  ) THEN
    EXECUTE 'DROP POLICY "Allow authenticated read/write on drying_logs" ON public.drying_logs';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename   = 'maintenance_logs'
      AND policyname  = 'Allow authenticated read/write on maintenance_logs'
  ) THEN
    EXECUTE 'DROP POLICY "Allow authenticated read/write on maintenance_logs" ON public.maintenance_logs';
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────
-- 4. Index helpers for common queries
-- ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_procurement_is_sold
  ON public.procurement (is_sold);

CREATE INDEX IF NOT EXISTS idx_procurement_farmer
  ON public.procurement (farmer_name);

-- ============================================================
-- END OF MIGRATION 002
-- ============================================================
