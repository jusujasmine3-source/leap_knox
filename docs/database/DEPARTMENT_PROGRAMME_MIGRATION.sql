-- ============================================================================
-- Digital LEAP — Department and Programme Reference Data Migration
-- ============================================================================
-- File: docs/database/DEPARTMENT_PROGRAMME_MIGRATION.sql
--
-- PURPOSE:
--   Create the departments and programmes tables for reference data management.
--   These tables support coordinator department scoping and student programme assignment.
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
    relname AS table_name
FROM pg_class
JOIN pg_namespace ON pg_namespace.oid = pg_class.relnamespace
WHERE nspname = 'public'
  AND relkind = 'r'
  AND relname IN ('departments', 'programmes')
ORDER BY relname;

-- ----------------------------------------------------------------------------
-- SECTION 2: MIGRATION SQL (ADDITIVE — CREATES NEW TABLES)
-- ----------------------------------------------------------------------------

-- 2.1 Create departments table
CREATE TABLE IF NOT EXISTS public.departments (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2.2 Create programmes table
CREATE TABLE IF NOT EXISTS public.programmes (
    id BIGSERIAL PRIMARY KEY,
    department_id BIGINT NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    duration_months INTEGER NOT NULL DEFAULT 24 CHECK (duration_months > 0),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (department_id, code)
);

-- 2.3 Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_programmes_department
    ON public.programmes(department_id);

CREATE INDEX IF NOT EXISTS idx_departments_code
    ON public.departments(code);

CREATE INDEX IF NOT EXISTS idx_programmes_code
    ON public.programmes(code);

-- 2.4 Add trigger to update updated_at timestamps (optional, requires function)
-- CREATE OR REPLACE FUNCTION update_updated_at_column()
-- RETURNS TRIGGER AS $$
-- BEGIN
--     NEW.updated_at = NOW();
--     RETURN NEW;
-- END;
-- $$ language 'plpgsql';
--
-- CREATE TRIGGER update_departments_updated_at
--     BEFORE UPDATE ON public.departments
--     FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
--
-- CREATE TRIGGER update_programmes_updated_at
--     BEFORE UPDATE ON public.programmes
--     FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------------------------
-- SECTION 3: POST-MIGRATION VERIFICATION
-- ----------------------------------------------------------------------------

-- 3.1 Verify departments table structure
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'departments'
ORDER BY ordinal_position;

-- 3.2 Verify programmes table structure
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'programmes'
ORDER BY ordinal_position;

-- 3.3 Verify foreign key constraint
SELECT
    conname,
    pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.programmes'::regclass
  AND contype = 'f';

-- 3.4 Verify unique constraints
SELECT
    conname,
    pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid IN ('public.departments'::regclass, 'public.programmes'::regclass)
  AND contype = 'u';

-- ----------------------------------------------------------------------------
-- SECTION 4: ROLLBACK STRATEGY
-- ----------------------------------------------------------------------------

-- 4.1 Drop programmes table first (due to foreign key)
DROP TABLE IF EXISTS public.programmes CASCADE;

-- 4.2 Drop departments table
DROP TABLE IF EXISTS public.departments CASCADE;

-- ============================================================================
-- END OF PROPOSAL
-- ============================================================================