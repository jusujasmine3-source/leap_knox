-- ============================================================================
-- Digital LEAP — Organisation Membership Migration
-- ============================================================================
-- File: docs/database/ORGANISATION_MEMBERSHIP_MIGRATION.sql
--
-- PURPOSE:
--   Create the organisation_memberships table for user-to-organization relationships.
--   Supports the organization role and organizational account management.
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
  AND relname IN ('users', 'organisations')
ORDER BY relname;

-- ----------------------------------------------------------------------------
-- SECTION 2: MIGRATION SQL (ADDITIVE — CREATES NEW TABLE)
-- ----------------------------------------------------------------------------

-- 2.1 Create organisation_memberships table
CREATE TABLE IF NOT EXISTS public.organisation_memberships (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    organisation_id BIGINT NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin', 'contact')),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT organisation_memberships_unique_user_org UNIQUE (user_id, organisation_id)
);

-- 2.2 Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_organisation_memberships_user
    ON public.organisation_memberships(user_id);

CREATE INDEX IF NOT EXISTS idx_organisation_memberships_organisation
    ON public.organisation_memberships(organisation_id);

-- ----------------------------------------------------------------------------
-- SECTION 3: POST-MIGRATION VERIFICATION
-- ----------------------------------------------------------------------------

-- 3.1 Verify organisation_memberships table structure
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'organisation_memberships'
ORDER BY ordinal_position;

-- 3.2 Verify foreign key constraints
SELECT
    conname,
    pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.organisation_memberships'::regclass
  AND contype = 'f';

-- 3.3 Verify unique constraint
SELECT
    conname,
    pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.organisation_memberships'::regclass
  AND contype = 'u';

-- ----------------------------------------------------------------------------
-- SECTION 4: ROLLBACK STRATEGY
-- ----------------------------------------------------------------------------

-- 4.1 Drop organisation_memberships table
DROP TABLE IF EXISTS public.organisation_memberships CASCADE;

-- ============================================================================
-- END OF PROPOSAL
-- ============================================================================