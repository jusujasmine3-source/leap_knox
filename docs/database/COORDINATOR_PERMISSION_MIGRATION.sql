-- ============================================================================
-- Digital LEAP — Coordinator Permission System Migration
-- ============================================================================
-- File: docs/database/COORDINATOR_PERMISSION_MIGRATION.sql
--
-- PURPOSE:
--   Create the permissions and coordinator_permissions tables for the
--   granular coordinator permission management system.
--
-- STATUS: PROPOSED — NOT APPROVED. Do not execute against production Supabase
--         without explicit database-owner approval.
--
-- SAFETY RULES:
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

-- 1.1 Confirm required tables exist
SELECT
    con.conname AS constraint_name,
    pg_get_constraintdef(con.oid) AS constraint_definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE rel.relname IN ('coordinator_profiles', 'users')
  AND nsp.nspname = 'public'
  AND con.contype = 'c'
ORDER BY rel.relname, con.conname;

-- ----------------------------------------------------------------------------
-- SECTION 2: MIGRATION SQL (ADDITIVE — CREATES NEW TABLES)
-- ----------------------------------------------------------------------------

-- 2.1 Create permissions table
CREATE TABLE IF NOT EXISTS public.permissions (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT
);

-- 2.2 Create coordinator_permissions table
CREATE TABLE IF NOT EXISTS public.coordinator_permissions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    coordinator_id BIGINT NOT NULL REFERENCES public.coordinator_profiles(id) ON DELETE CASCADE,
    permission_code TEXT NOT NULL REFERENCES public.permissions(code) ON DELETE CASCADE,
    department TEXT,
    granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    granted_by_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
    CONSTRAINT coordinator_permissions_unique UNIQUE (coordinator_id, permission_code, department)
);

-- 2.3 Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_coordinator_permissions_coordinator
    ON public.coordinator_permissions(coordinator_id);

CREATE INDEX IF NOT EXISTS idx_coordinator_permissions_permission
    ON public.coordinator_permissions(permission_code);

CREATE INDEX IF NOT EXISTS idx_coordinator_permissions_department
    ON public.coordinator_permissions(department);

-- ----------------------------------------------------------------------------
-- SECTION 3: SEED DEFAULT PERMISSIONS
-- ----------------------------------------------------------------------------

INSERT INTO public.permissions (code, name, description) VALUES
    ('view_pending_students', 'View Pending Students', 'View the list of pending student registrations in assigned departments'),
    ('approve_students', 'Approve Students', 'Approve pending student accounts in assigned departments'),
    ('reject_students', 'Reject Students', 'Reject pending student accounts in assigned departments'),
    ('view_approved_students', 'View Approved Students', 'View approved student accounts in assigned departments'),
    ('manage_students', 'Manage Students', 'Manage student profiles and internship activities in assigned departments'),
    ('view_departmental_reports', 'View Departmental Reports', 'View reports and analytics for assigned departments'),
    ('manage_internships', 'Manage Internships', 'Create and manage internship opportunities in assigned departments'),
    ('view_approval_history', 'View Approval History', 'View historical approval decisions for assigned departments')
ON CONFLICT (code) DO NOTHING;

-- ----------------------------------------------------------------------------
-- SECTION 4: POST-MIGRATION VERIFICATION
-- ----------------------------------------------------------------------------

-- 4.1 Verify permissions table
SELECT * FROM public.permissions ORDER BY code;

-- 4.2 Verify coordinator_permissions table structure
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'coordinator_permissions'
ORDER BY ordinal_position;

-- 4.3 Verify unique constraint
SELECT
    conname,
    pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.coordinator_permissions'::regclass
  AND contype = 'u';

-- ----------------------------------------------------------------------------
-- SECTION 5: ROLLBACK STRATEGY
-- ----------------------------------------------------------------------------

-- 5.1 Drop coordinator_permissions table (cascades to dependent objects)
DROP TABLE IF EXISTS public.coordinator_permissions CASCADE;

-- 5.2 Drop permissions table
DROP TABLE IF EXISTS public.permissions CASCADE;

-- ============================================================================
-- END OF PROPOSAL
-- ============================================================================