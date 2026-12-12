-- ============================================================================
-- Digital LEAP — Administrator Role Constraint Migration Proposal
-- ============================================================================
-- File: docs/database/ADMIN_ROLE_CONSTRAINT_MIGRATION.sql
--
-- PURPOSE:
--   Expand the `users_role_check` check constraint on the `users` table to
--   permit the `admin` and `organization` role values, in addition to the
--   currently permitted `student`, `coordinator`, and `supervisor`.
--
-- STATUS: PROPOSED — NOT APPROVED. Do not execute against production Supabase
--         without explicit database-owner approval.
--
-- SAFETY RULES (read before executing):
--   1. Do not connect to production Supabase.
--   2. Do not execute this SQL against production Supabase.
--   3. Do not run Django migrations against the shared production database.
--   4. Do not change production database constraints without explicit approval.
--   5. Do not expose database credentials in this file or in output.
--   6. Test against an isolated local PostgreSQL database first.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- SECTION 1: PRE-MIGRATION CHECKS
-- ----------------------------------------------------------------------------
-- Run these against the target database BEFORE applying the migration.
-- They identify the current constraint definition and any unexpected role
-- values that could be affected by the change.

-- 1.1 Confirm the users table exists and its current constraints.
SELECT
    con.conname AS constraint_name,
    pg_get_constraintdef(con.oid) AS constraint_definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE rel.relname = 'users'
  AND nsp.nspname = 'public'
  AND con.contype = 'c'
ORDER BY con.conname;

-- 1.2 Identify all distinct role values currently in the users table.
--     Expected: student, coordinator, supervisor.
--     Any other value indicates data drift that must be resolved before migration.
SELECT DISTINCT role
FROM public.users
ORDER BY role;

-- 1.3 Count rows per role to establish a baseline for post-migration verification.
SELECT role, COUNT(*) AS row_count
FROM public.users
GROUP BY role
ORDER BY role;

-- 1.4 Confirm no existing rows use the roles being added (admin, organization).
--     This migration is additive; it does not reclassify existing rows.
SELECT role, COUNT(*) AS row_count
FROM public.users
WHERE role IN ('admin', 'organization')
GROUP BY role;

-- ----------------------------------------------------------------------------
-- SECTION 2: MIGRATION SQL (ADDITIVE — PRESERVES EXISTING DATA)
-- ----------------------------------------------------------------------------
-- This migration drops and recreates the check constraint with the expanded
-- role list. It does NOT drop or recreate the users table, does NOT modify
-- any existing rows, and does NOT change column types or nullability.

-- 2.1 Drop the existing constraint.
ALTER TABLE public.users
    DROP CONSTRAINT IF EXISTS users_role_check;

-- 2.2 Add the expanded constraint permitting all five application roles.
ALTER TABLE public.users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('student', 'coordinator', 'supervisor', 'organization', 'admin'));

-- ----------------------------------------------------------------------------
-- SECTION 3: POST-MIGRATION VERIFICATION
-- ----------------------------------------------------------------------------
-- Run these against the target database AFTER applying the migration.

-- 3.1 Confirm the constraint definition now includes all five roles.
SELECT
    con.conname AS constraint_name,
    pg_get_constraintdef(con.oid) AS constraint_definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE rel.relname = 'users'
  AND nsp.nspname = 'public'
  AND con.contype = 'c'
  AND con.conname = 'users_role_check';

-- 3.2 Confirm row counts are unchanged from the pre-migration baseline.
SELECT role, COUNT(*) AS row_count
FROM public.users
GROUP BY role
ORDER BY role;

-- 3.3 Confirm a test insert with role='admin' succeeds (then clean up).
--     Run only in a disposable test database; roll back afterward.
BEGIN;
INSERT INTO public.users (id, full_name, email, role, account_status)
VALUES (999999999, 'Constraint Verification', 'constraint-verify@example.com', 'admin', 'pending');
SELECT * FROM public.users WHERE id = 999999999;
DELETE FROM public.users WHERE id = 999999999;
ROLLBACK;

-- 3.4 Confirm a test insert with role='organization' succeeds (then clean up).
BEGIN;
INSERT INTO public.users (id, full_name, email, role, account_status)
VALUES (999999998, 'Constraint Verification', 'constraint-verify-org@example.com', 'organization', 'pending');
SELECT * FROM public.users WHERE id = 999999998;
DELETE FROM public.users WHERE id = 999999998;
ROLLBACK;

-- ----------------------------------------------------------------------------
-- SECTION 4: ROLLBACK STRATEGY
-- ----------------------------------------------------------------------------
-- If the migration causes issues, restore the original constraint without
-- dropping or recreating the users table and without modifying existing rows.

-- 4.1 Drop the expanded constraint.
ALTER TABLE public.users
    DROP CONSTRAINT IF EXISTS users_role_check;

-- 4.2 Recreate the original constraint (student, coordinator, supervisor only).
ALTER TABLE public.users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('student', 'coordinator', 'supervisor'));

-- 4.3 After rollback, any rows with role='admin' or 'organization' will
--     violate the constraint on UPDATE/INSERT but existing rows remain intact
--     (PostgreSQL does not enforce check constraints retroactively on existing
--     rows unless VALIDATE is used). To fully restore, reclassify or remove
--     any admin/organization rows created after the expansion.

-- ----------------------------------------------------------------------------
-- SECTION 5: SCHEMA DEPENDENCIES AND LIMITATIONS
-- ----------------------------------------------------------------------------
-- Dependencies:
--   - The `users` table must exist in the `public` schema.
--   - The `users_role_check` constraint must currently exist with the name
--     `users_role_check`.
--   - The `role` column must be of type TEXT (or a type compatible with the
--     check constraint values).
--
-- Limitations:
--   - The actual production Supabase schema has NOT been verified against this
--     proposal. The constraint name, table name, and column definitions are
--     taken from the Django model source (backend/apps/accounts/models.py) and
--     the supabase migration file (backend/apps/accounts/supabase_migrations/
--     0001_initial.py). The live schema may differ.
--   - No connection to production Supabase was made to confirm the actual
--     constraint definition. The database owner must verify the live schema
--     before approving this migration.
--   - This migration only expands the role check constraint. It does NOT
--     create the `departments`, `programmes`, or `organisation_memberships`
--     tables proposed in the investigation report; those require separate
--     approval and migration planning.
--
-- Related Django model state:
--   - backend/apps/accounts/models.py: User.ROLE_CHOICES already includes
--     'organization' and 'admin'. The model layer is ready; only the database
--     constraint blocks inserts.
--   - backend/apps/accounts/supabase_migrations/0001_initial.py: defines the
--     same three-role constraint; this file is a migration state record, not
--     an executable migration against Supabase.

-- ============================================================================
-- END OF PROPOSAL
-- ============================================================================
