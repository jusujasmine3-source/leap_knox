# Schema Reconciliation Status

## Architecture

The Django project maps 14 externally owned domain tables with `managed = False`. The custom `users` table is migrated separately through the protected Supabase migration module. Legacy per-app migrations are quarantined and must not be run against the live database.

## Protected Domain Tables

`users`, `student_profiles`, `coordinator_profiles`, `supervisor_profiles`, `organisations`, `internships`, `applications`, `placements`, `reports`, `evaluations`, `notifications`, `account_approvals`, `audit_logs`, `student_attendance`.

## Verification Method

Use only an approved, isolated PostgreSQL database:

```powershell
$env:DIGITAL_LEAP_SCHEMA_TEST_DATABASE="1"
python manage.py check_protected_schema
```

The command is explicitly guarded to reject Supabase hosts and production-like databases.

## Live Status

- Live table inventory: NOT VERIFIED.
- Live type/nullability/identity: NOT VERIFIED.
- Live primary/unique/foreign/check constraints: NOT VERIFIED.
- Supabase migration state: NOT VERIFIED.
- Schema changes: NONE EXECUTED.

Do not run `makemigrations` or `migrate` against Supabase until the existing schema owner approves the reconciliation result.
