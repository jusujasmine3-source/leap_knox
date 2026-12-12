# Production Database Migration Guide — Admin Role Constraint

**Status: PROPOSED — NOT APPROVED. Do not execute against production Supabase without explicit database-owner approval.**

---

## 1. Purpose

Expand the `users_role_check` PostgreSQL check constraint on the `users` table to permit the `admin` and `organization` role values, in addition to the currently permitted `student`, `coordinator`, and `supervisor`.

## 2. Background

The Django application model (`backend/apps/accounts/models.py`) defines five roles in `User.ROLE_CHOICES`:

- `student` — Student account
- `coordinator` — LEAP Coordinator
- `supervisor` — Academic Supervisor
- `organization` — Host Organization
- `admin` — University Administrator

However, the database check constraint `users_role_check` only permits three of these values:

```sql
CHECK (role IN ('student', 'coordinator', 'supervisor'))
```

This prevents any administrator or organization account from being inserted into the `users` table, regardless of application code. The application layer is ready; only the database constraint blocks the insert.

## 3. Verification Against Repository Definitions

| Item | Repository Definition | SQL Proposal |
|---|---|---|
| Constraint name | `users_role_check` (`models.py:74`) | ✓ Matches |
| Table name | `users` (`db_table = "users"`, `models.py:70`) | ✓ Matches |
| Column | `role` (TEXT, `models.py:54`) | ✓ Matches |
| Current values | student, coordinator, supervisor (`models.py:73`) | ✓ Matches |
| Required values | student, coordinator, supervisor, organization, admin | ✓ Proposal expands to all five |
| Supabase migration file | `supabase_migrations/0001_initial.py:66-68` — same 3-role constraint | ✓ Consistent |

**Note:** The actual production Supabase schema has NOT been verified against this proposal. The constraint name, table name, and column definitions are taken from repository source files. The live schema may differ if manual changes were made outside the codebase. The database owner must verify the live schema before approving.

## 4. Impact Assessment

| Aspect | Impact |
|---|---|
| Existing rows | **None.** The migration is additive — it does not modify, delete, or reclassify any existing rows. |
| Table structure | **None.** Only the check constraint definition changes. Column types, indexes, and other constraints are unaffected. |
| Application behavior | **Enables** admin and organization account creation. No existing functionality changes. |
| Downtime | **Minimal.** `ALTER TABLE ... ADD CONSTRAINT` requires a brief lock on the `users` table. For a small system, this takes milliseconds. |
| Reversibility | **Available.** Rollback SQL is provided in Section 7. |

## 5. Pre-Migration Verification Checklist

Run these queries against the production database **before** applying the migration. Do not proceed if any check returns unexpected results.

### 5.1 Confirm the users table and its current constraints

```sql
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
```

**Expected output:** Two constraints — `users_role_check` with `('student', 'coordinator', 'supervisor')` and `users_account_status_check` with `('pending', 'approved', 'rejected', 'suspended')`.

**If the output differs:** Stop. The live schema does not match the repository definition. Investigate before proceeding.

### 5.2 Identify all distinct role values currently in use

```sql
SELECT DISTINCT role FROM public.users ORDER BY role;
```

**Expected output:** student, coordinator, supervisor (subset of these three).

**If other values appear:** Data drift exists. Investigate before proceeding — the migration may fail or leave inconsistent data.

### 5.3 Record row counts per role (baseline)

```sql
SELECT role, COUNT(*) AS row_count
FROM public.users
GROUP BY role
ORDER BY role;
```

**Record these numbers.** They will be used to verify no data loss after migration.

### 5.4 Confirm no existing admin/organization rows

```sql
SELECT role, COUNT(*) AS row_count
FROM public.users
WHERE role IN ('admin', 'organization')
GROUP BY role;
```

**Expected output:** Empty result (0 rows). If rows exist, they were inserted via a different mechanism (direct SQL or constraint was previously relaxed). Document this finding.

---

## 6. Migration Execution

**Prerequisites:**
- [ ] Database-owner approval obtained
- [ ] Pre-migration checks (Section 5) completed with expected results
- [ ] Production backup verified current (see `docs/DISASTER_RECOVERY_AND_BACKUP_PLAN.md`)
- [ ] Migration window scheduled (brief lock on `users` table)
- [ ] Application deployment paused or prepared for brief interruption

**Execution SQL** (from `docs/database/ADMIN_ROLE_CONSTRAINT_MIGRATION.sql`, Section 2):

```sql
-- Drop the existing constraint
ALTER TABLE public.users
    DROP CONSTRAINT IF EXISTS users_role_check;

-- Add the expanded constraint permitting all five application roles
ALTER TABLE public.users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('student', 'coordinator', 'supervisor', 'organization', 'admin'));
```

**Execution method:** Run via Supabase SQL editor or `psql` against the production database. This is a manual SQL operation — do NOT run Django migrations against production.

---

## 7. Rollback Procedure

If the migration causes unexpected issues, restore the original constraint:

```sql
-- Drop the expanded constraint
ALTER TABLE public.users
    DROP CONSTRAINT IF EXISTS users_role_check;

-- Recreate the original constraint
ALTER TABLE public.users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('student', 'coordinator', 'supervisor'));
```

**Important:** After rollback, any rows with `role = 'admin'` or `role = 'organization'` created after the expansion will violate the constraint on UPDATE/INSERT but existing rows remain intact (PostgreSQL does not enforce check constraints retroactively on existing rows unless `VALIDATE` is explicitly called). To fully restore, reclassify or remove any admin/organization rows created after the expansion before rolling back.

---

## 8. Post-Migration Verification

Run these queries **after** applying the migration:

### 8.1 Confirm the expanded constraint

```sql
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
```

**Expected:** Constraint definition includes all five roles.

### 8.2 Confirm row counts unchanged

```sql
SELECT role, COUNT(*) AS row_count
FROM public.users
GROUP BY role
ORDER BY role;
```

**Expected:** Row counts identical to the pre-migration baseline (Section 5.3).

### 8.3 Test admin role insert (disposable test only)

Only run in a test environment or with explicit approval. The following uses a transaction that rolls back:

```sql
BEGIN;
INSERT INTO public.users (id, full_name, email, role, account_status)
VALUES (999999999, 'Constraint Verification', 'constraint-verify@example.com', 'admin', 'pending');
SELECT * FROM public.users WHERE id = 999999999;
DELETE FROM public.users WHERE id = 999999999;
ROLLBACK;
```

---

## 9. Approval Requirements

| Role | Responsibility |
|---|---|
| Database owner | Approve the schema change and migration timing |
| Technical operator | Execute pre-migration checks, apply migration, run verification |
| Application administrator | Provision initial admin after migration succeeds |

**Approval must be explicit.** Do not execute this migration without documented authorization from the database owner.

---

## 10. Related Documentation

- `docs/database/ADMIN_ROLE_CONSTRAINT_MIGRATION.sql` — Full SQL proposal with pre/post checks and rollback
- `docs/FINAL_PRODUCTION_READINESS_REPORT.md` — Overall readiness assessment
- `docs/DISASTER_RECOVERY_AND_BACKUP_PLAN.md` — Backup before migration
