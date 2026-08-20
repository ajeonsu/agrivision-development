-- ============================================================
-- AgriVision — Pre-Deployment Seed Cleanup
-- Run ONCE before capstone defense / production launch
-- This removes ALL test/demo data while preserving real records
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Remove demo accounts (@agrivision.test domain)
-- The seed SQL created 3 accounts:
--   admin@agrivision.test   → super_admin
--   staff@agrivision.test   → staff
--   manager@agrivision.test → business_management
--
-- IMPORTANT: Only run this when you have created your REAL
-- production accounts through the User Management UI first.
-- ─────────────────────────────────────────────────────────────

-- Step 1: Remove identities (required before deleting users)
DELETE FROM auth.identities
WHERE user_id IN (
  SELECT id FROM auth.users WHERE email LIKE '%@agrivision.test'
);

-- Step 2: Remove profiles (cascade will handle via FK, but explicit is safer)
DELETE FROM public.profiles
WHERE id IN (
  SELECT id FROM auth.users WHERE email LIKE '%@agrivision.test'
);

-- Step 3: Remove the auth users themselves
DELETE FROM auth.users
WHERE email LIKE '%@agrivision.test';

-- ─────────────────────────────────────────────────────────────
-- 2. Remove ALL dummy/seed operational data
-- Uncomment the sections you want to clear.
-- Leave commented if you want to keep real data you've entered.
-- ─────────────────────────────────────────────────────────────

-- Clear seed drying schedules (comment out to keep real ones)
-- DELETE FROM public.drying_schedules WHERE created_at < '2026-01-01';

-- Clear seed procurement records (comment out to keep real ones)
-- DELETE FROM public.procurement WHERE notes LIKE '%seed%' OR notes LIKE '%dummy%';

-- Clear seed transactions (comment out to keep real ones)
-- DELETE FROM public.transactions WHERE notes::text LIKE '%dummy%';

-- Clear seed operational costs
-- DELETE FROM public.operational_costs WHERE description LIKE '%seed%';

-- ─────────────────────────────────────────────────────────────
-- 3. Verification — run these to confirm cleanup
-- ─────────────────────────────────────────────────────────────
-- SELECT email, created_at FROM auth.users ORDER BY created_at;
-- SELECT COUNT(*) AS remaining_profiles FROM public.profiles;
-- SELECT COUNT(*) AS procurement_records FROM public.procurement;

-- ============================================================
-- END OF SEED CLEANUP SCRIPT
-- ============================================================
