# Backend Re-Audit

## Initial Findings

- Backend: Django 5.2 + Django REST Framework.
- Settings: PostgreSQL-required with Supabase settings, test settings, and legacy settings.
- Database models: 14 protected domain tables use `managed = False`.
- Authentication: cookie JWT with refresh rotation and CSRF checks.
- API: modular routes for accounts, opportunities, applications, placements, supervision, reports, notifications, analytics, and administration.

## Problems Discovered and Resolved

- `backend/.env` was missing; it is now created with blank credentials and no placeholders that resemble real passwords.
- Django startup did not reliably preload `.env` before settings selection in `manage.py`, WSGI, or ASGI; each entrypoint now loads `backend/.env` first.
- Normal settings still contained an opt-in SQLite fallback; it has been removed.
- Supabase settings did not report all missing credentials in one actionable error; aggregate validation was added.
- Frontend fallback mode was mock/development; HTTP is now the fallback and a real HTTP `.env.local` is present.

## Remaining Blockers

- No real Supabase password, database host, or database role credentials are present.
- No live PostgreSQL runtime is available for the disposable test suite.
- Supabase schema reconciliation is not executed without approved isolated access.
- Live frontend-backend-Supabase workflows are not executed.
