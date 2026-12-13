# Supabase Connection Guide

## Required Manual Configuration

Open `backend/.env`. This file is local and gitignored. Populate only placeholder values from the approved Supabase project.

For direct configuration, set:

- `DB_NAME`: PostgreSQL database name, normally `postgres`.
- `DB_USER`: PostgreSQL database role.
- `DB_PASSWORD`: database role password.
- `DB_HOST`: Supabase pooler or direct database host.
- `DB_PORT`: `5432` for Session Pooler or `6543` for Transaction Pooler.
- `DB_SSLMODE`: `require`.
- `DB_CONN_MAX_AGE`: persistent connection seconds, for example `60`.
- `DB_CONNECT_TIMEOUT`: connection timeout seconds, for example `10`.

Alternative: set `DATABASE_URL` to the approved PostgreSQL connection string. Do not place the string in source or documentation.

## Obtain Connection Details

In Supabase Dashboard:

1. Open the approved project.
2. Open Project Settings.
3. Open Database.
4. Select the PostgreSQL connection string and pooler mode.
5. Use Session Pooler for persistent Django connections or Transaction Pooler for serverless/short-lived deployments.
6. Confirm the password belongs to the approved database role.

## Start Locally for Supabase

```powershell
cd backend
Copy-Item .env.example .env
# Populate .env manually
$env:DJANGO_SETTINGS_MODULE="leap_backend.supabase_settings"
$env:DJANGO_DEBUG="false"
python manage.py check
python manage.py shell -c "from django.db import connection; connection.ensure_connection(); print(connection.vendor)"
```

Do not run migrations or test suites until schema ownership and live compatibility are approved.

## Database Owner Responsibilities Before Go-Live

The application code is ready, but the following steps must be performed by the
database owner against the existing Supabase project, in this order. None of
these were performed during development; production Supabase was not modified.

1. **Widen the role constraint** — apply `docs/database/ADMIN_ROLE_CONSTRAINT_MIGRATION.sql`
   so `users_role_check` accepts `admin` and `organization` in addition to
   `student`, `coordinator`, and `supervisor`. Without this, administrator and
   organization accounts cannot be created.
2. **Install coordinator permissions** — apply `docs/database/COORDINATOR_PERMISSION_MIGRATION.sql`
   (creates `permissions` and `coordinator_permissions` and seeds the permission
   catalog). Until then, coordinator student approvals fail closed with a clear
   403 message by design.
3. **Grant coordinator permissions** — assign each coordinator at least
   `view_pending_students`, `approve_students`, and `reject_students` (optionally
   scoped to their department) via Admin → Permissions in the UI, or,
   equivalently, rows in `coordinator_permissions`.
4. **Verify schema compatibility** — run
   `python manage.py check_protected_schema` with
   `DJANGO_SETTINGS_MODULE=leap_backend.supabase_settings` and the populated
   `backend/.env`. Resolve every reported mismatch before proceeding.
5. **Provision the first administrator** — open `/setup` (or run
   `provision_initial_admin`) exactly once; setup closes automatically afterwards.
6. **Optional, only if approved** — apply
   `docs/database/DEPARTMENT_PROGRAMME_MIGRATION.sql` and/or
   `docs/database/ORGANISATION_MEMBERSHIP_MIGRATION.sql` before enabling the
   department/programme catalogs or organization self-service; those portals
   currently return a professional 503 until the tables exist.

## Security Rules

- Never commit `.env`.
- Never place credentials in frontend variables.
- Never paste credentials into chats, logs, screenshots, or documentation.
- Use the secret manager for deployed environments.
