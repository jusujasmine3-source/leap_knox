# Digital LEAP Backend Validation Status

This status note supplements the historical pre-implementation report. It
records the current application contract and the checks that were actually
performed; it is not a production-readiness approval.

## Current validation

| Area | Status | Evidence |
|---|---|---|
| Frontend TypeScript | PASSED | `npx.cmd tsc --noEmit` completed with no errors |
| Frontend ESLint | PASSED | `npm.cmd run lint` completed with no warnings or errors |
| Frontend unit tests | PASSED | `npm.cmd test -- --reporter=default`: 65 passed, 0 failed |
| Frontend production build | PASSED | `npm.cmd run build` completed and generated all routes |
| Django system checks | PASSED | `python manage.py check --settings=leap_backend.settings` using explicit local SQLite fallback; not a database integration test |
| Django production security checks | PASSED | `python manage.py check --deploy --tag security --settings=leap_backend.settings` using a placeholder secret and a loopback-only placeholder database URL |
| Python syntax compilation | PASSED | `python -m compileall -q apps leap_backend` |
| PostgreSQL API/permission tests | BLOCKED | No local PostgreSQL binaries and no running Docker Desktop engine |
| Current live-schema comparison | NOT TESTED | No live Supabase connection was made; previous metadata notes are historical evidence only |
| Migrations, Supabase writes, deployment | NOT RUN | No migration or deployment command was run |

The backend tests in `apps/accounts/test_postgres_api.py` are authored to require
PostgreSQL and create their unmanaged domain tables only in Django's disposable
test database. They have not been executed. Their intended command is:

```powershell
$env:DIGITAL_LEAP_TEST_DATABASE_URL = "postgresql://<local-user>:<local-password>@localhost:5432/digital_leap_test_local"
python manage.py test apps.accounts.test_postgres_api --settings=leap_backend.test_settings
```

The database URL must use a loopback host and a database name beginning with
`digital_leap_test_`. The test settings reject Supabase hostnames and all
non-loopback hosts before Django opens a connection. PostgreSQL must be
installed locally, or Docker Desktop must be running and able to host a
disposable local PostgreSQL instance. Do not replace these tests with SQLite
and report them as PostgreSQL validation.

## Implemented API inventory

All paths below are under `/api/v1/`. Cookie-authenticated write requests
require a CSRF token. DRF list routes use page-number pagination (20 rows per
page); the frontend HTTP client follows same-origin `next` links and rejects
links outside the configured API origin.

| Endpoint | Methods | Current behavior |
|---|---|---|
| `/auth/csrf/` | GET | Returns CSRF token |
| `/auth/login/` | POST | Issues HttpOnly access and refresh cookies for approved users |
| `/auth/register/` | POST | Creates pending student registration; no role is accepted from the client |
| `/auth/me/` | GET | Restores current cookie-authenticated session |
| `/auth/refresh/` | POST | Rotates the access session using the refresh cookie |
| `/auth/logout/` | POST | Invalidates the current token version and clears cookies |
| `/auth/password-reset/` | POST | Sends reset instructions only when email delivery is configured |
| `/auth/password-reset/confirm/` | POST | Confirms a valid reset token and password |
| `/auth/activate/` | POST | Explicitly unavailable: schema has no email-verification state |
| `/students/`, `/students/{id}/` | GET, PATCH | Student self-access; coordinators see their department; supervisors see students assigned to them. Only profile fields are patchable. |
| `/supervisors/`, `/supervisors/{id}/` | GET | Coordinators see approved supervisors in their department; a supervisor can see their own record |
| `/account-approvals/` | GET, POST | Coordinators list and decide pending student accounts only in their configured department |
| `/opportunities/`, `/opportunities/{id}/` | GET | Students see currently open opportunities; coordinators may read all. Writes are unsupported. |
| `/applications/`, `/applications/{id}/` | GET, POST | Students see and submit their own applications; coordinators read applications within their department |
| `/applications/{id}/withdraw/` | POST | Student withdraws their own eligible application |
| `/applications/{id}/review/` | POST | Department coordinator reviews eligible applications |
| `/placements/`, `/placements/{id}/` | GET, POST | Student/supervisor/coordinator reads are scoped; coordinators create placements from approved applications |
| `/placements/{id}/assign-supervisor/` | POST | Department coordinator assigns an approved, same-department supervisor |
| `/reports/`, `/reports/{id}/` | GET, POST | Student submits their report; reads are scoped by student, assigned supervisor, or coordinator department |
| `/reports/{id}/review/` | POST | Assigned supervisor reviews a report |
| `/evaluations/`, `/evaluations/{id}/` | GET, POST, PATCH | Students read their own evaluations; assigned supervisors create and patch evaluations; coordinators read within their department |
| `/attendance/`, `/attendance/{id}/` | GET, POST | Students and coordinators have scoped reads; assigned supervisors record attendance |
| `/notifications/`, `/notifications/{id}/` | GET | Authenticated user sees only their own notifications |
| `/notifications/{id}/mark-read/` | POST | Marks only the authenticated user's notification read |
| `/notifications/mark-all-read/` | POST | Marks the authenticated user's notifications read |
| `/analytics/dashboard/` | GET | Returns role-scoped student, supervisor, or coordinator counts |
| `/admin/users/` | GET | Admin-only code exists, but the existing database role constraint does not permit an admin role |
| `/health/` | GET | Health check |
| `/api/v1/schema/`, `/api/v1/docs/` | GET | OpenAPI schema and documentation routes |

## Permission matrix

| Resource | Student | Coordinator | Supervisor | Organization / admin |
|---|---|---|---|---|
| Student profile | Own GET/PATCH | Department GET | Assigned-student GET | Denied |
| Supervisor directory | Denied | Approved supervisors in department | Own record | Denied |
| Account approvals | Denied | Pending students in department; approve/reject | Denied | Denied |
| Opportunities | Open, unexpired GET | Read-only GET | Denied | Denied |
| Applications | Own GET/submit/withdraw | Department GET/review | Denied | Denied |
| Placements | Own GET | Department GET/create/assign | Assigned GET | Denied |
| Reports | Own GET/submit | Department GET | Assigned GET/review | Denied |
| Evaluations | Own GET | Department GET | Assigned GET/create/PATCH | Denied |
| Attendance | Own GET | Department GET | Assigned GET/record | Denied |
| Notifications | Own GET/read | Own GET/read | Own GET/read | Denied |
| Private file delivery | No backend endpoint or permission behavior exists | No backend endpoint | No backend endpoint | No backend endpoint |

Server querysets and write services apply the relevant ownership and department
checks. Frontend route guards are UX only and are not an authorization
substitute.

## Workflow and schema boundaries

- Supervision visits are not implemented. `student_attendance` records
  attendance and must not be used as a visit substitute. Real visits require an
  approved table/schema for visit date, participants, mode, observations,
  outcomes, follow-up, and any rating fields, plus defined retention and
  permissions.
- Attendance is implemented separately and requires an assigned placement.
  The backend endpoint and HTTP client exist, but there is currently no
  frontend attendance-recording or attendance-history page.
- Evaluation creation is `POST /evaluations/`; updates are `PATCH
  /evaluations/{id}/`. Evaluation criteria beyond the existing scalar fields
  need approved schema support.
- Placement creation derives student, organization, and internship from an
  approved application. Assignment validates an approved supervisor in the
  coordinator's department. No confirmation workflow is exposed.
- Organization membership, organization account registration, organization
  application access, and organization opportunity management are unavailable:
  the schema has no organization-user relationship or organization role.
- Administrator account workflows remain unavailable because the existing
  `users.role` constraint permits only `student`, `coordinator`, and
  `supervisor`. Do not widen it or bypass it without database approval.
- Department and programme catalogs are unavailable; current profile values
  are text. Normalizing them requires approved tables and relationships.
- Report serializers do not expose `file_url`, and no private-file upload or
  delivery endpoint exists. Private report-file access has not been
  implemented or tested.
- Password reset returns a service-unavailable response until outbound email
  delivery is configured. Email activation remains unavailable because there
  is no verification state in the schema.

## Database compatibility and deployment blockers

Earlier project notes describe 14 unmanaged domain tables, BIGINT identifiers,
shared profile/user IDs, foreign keys, and PostgreSQL metadata. That evidence
is not a current database read. No direct comparison against the protected
Supabase schema was performed in this validation stage. Do not treat model
definitions or historical metadata as proof of current schema compatibility.

The current model source maps these 14 existing tables as unmanaged:
`users`, `student_profiles`, `coordinator_profiles`, `supervisor_profiles`,
`organisations`, `internships`, `applications`, `placements`, `reports`,
`evaluations`, `notifications`, `account_approvals`, `audit_logs`, and
`student_attendance`. Profile primary keys use `id` and point to `users.id`;
the other domain IDs are modeled as BIGINT auto fields.

The legacy `apps/*/migrations/0001_initial.py` files do contain
`CreateModel` operations for the older UUID-based schema. They are disabled by
`leap_backend.supabase_settings.MIGRATION_MODULES`; that settings module uses
the separate `accounts/supabase_migrations/0001_initial.py`, whose `User`
model is unmanaged. Thus, source inspection finds no protected-domain table
creation intended under `supabase_settings`, but the legacy migrations would
create incompatible tables under `leap_backend.settings`. The migration plan
was not run in this stage, and this source inspection does not verify the live
PostgreSQL schema.

When an approved, disposable local PostgreSQL schema is available, the
read-only compatibility check is:

```powershell
$env:DIGITAL_LEAP_SCHEMA_TEST_DATABASE = "1"
python manage.py check_protected_schema --settings=leap_backend.supabase_settings
```

It verifies table/column sets, PostgreSQL types, nullability, identity/default
metadata, primary and unique keys, foreign keys, and check constraints. It was
not run because no local PostgreSQL server was available; it must not be
pointed at Supabase without separate approval.

The test host guard was verified by setting
`DIGITAL_LEAP_TEST_DATABASE_URL` to a placeholder URL at `db.supabase.co`; Django
refused configuration with the expected error before opening a database
connection. Loopback-only checks also rejected `remote.example` for both
automated tests and the protected-schema inspection command. `localhost`,
`127.0.0.1`, and `::1` were accepted by the host-validation helper.

Production cookie settings require deployment-specific configuration:

- Set exact `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`.
- Use `COOKIE_SAMESITE=None` with HTTPS and secure cookies only if the frontend
  and API are cross-site; otherwise preserve the stricter same-site policy.
- Configure `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, database credentials,
  and email delivery through the deployment secret manager.
- Confirm HTTPS termination and proxy settings before deployment.

Do not deploy until the isolated PostgreSQL suite passes and the protected
schema has been reconfirmed read-only against approved metadata.
