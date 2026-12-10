# Backend Readiness Report

## Framework and Structure

- Framework: Django 5.2 with Django REST Framework.
- Authentication: custom cookie-backed JWT authentication.
- Database: PostgreSQL via psycopg, with managed custom-user migrations and externally managed domain tables.
- API: `/api/v1/` modular routers and explicit authentication views.

## Existing Implemented Areas

- Registration, login, logout, refresh, current-user, and account activation boundary.
- Student/coordinator/supervisor profile reads and student profile updates.
- Account approval workflow.
- Opportunities, applications, placements, reports, evaluations, attendance, and notifications.
- Role-scoped analytics dashboard.
- CSRF, CORS, throttling, password validation, cookie security, and database-host guards.
- Disposable PostgreSQL test settings and protected-schema comparison command.

## Missing or Unverified

- Live Supabase credentials and connection.
- Live protected-schema reconciliation.
- Live PostgreSQL API and permission suite.
- HTTP frontend workflow verification against a running Django server.
- Organization, administrator, department, and programme workflows remain outside the approved current role/schema scope.
- Supervision visits, private file delivery, and email activation require additional approved schema/business support.

## Database Status

- Local PostgreSQL: NOT VERIFIED.
- Supabase-ready configuration: COMPLETED.
- Supabase connected: NOT VERIFIED.
- Protected schema reconciled: NOT VERIFIED.

## Next Implementation Step

Populate `backend/.env` manually, then use `leap_backend.supabase_settings` in an authorized environment and run read-only schema/health verification before migrations or writes.
