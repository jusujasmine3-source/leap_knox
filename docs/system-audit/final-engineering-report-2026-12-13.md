# Final Engineering Report — Full System Audit & Repair

**Date:** 2026-12-13
**Repository:** Digital LEAP internship management system (Next.js frontend + Django/DRF backend, PostgreSQL/Supabase)
**Scope:** Complete audit, repair, frontend–backend integration verification, and
Supabase readiness preparation. The original developer's Supabase credentials
were **not** available and were **not** requested; no production database was
accessed or modified. All database verification used a disposable local
PostgreSQL 18 cluster (port 5433, temporary directory outside the repo) with
scratch databases that were dropped afterwards.

> **Important context:** when this audit began, the working tree already
> contained a large body of uncommitted feature work (initial-admin setup,
> coordinator provisioning/permissions, entry portals, landing page). That work
> was treated as the existing product: it was audited, repaired where defective,
> and verified — not rewritten. `git status` therefore shows both that prior
> work and this audit's repairs.

---

## 1. Repository health summary

| Area | State |
|---|---|
| Frontend build / typecheck / tests | ✅ Passing (see §7) |
| Backend Django checks / tests | ✅ Passing on local PostgreSQL |
| Frontend↔backend contracts | ✅ Repaired and covered by contract tests + live HTTP smoke |
| Authentication & RBAC | ✅ Verified end-to-end locally |
| Supabase readiness | 🟡 Code/config ready; **live connection blocked on database-owner credentials and schema migrations** (see §8) |
| Production readiness claim | ❌ **Not claimed** — production Supabase schema integration remains unverified |

## 2. Architecture (as found)

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind, TanStack Query,
  React Hook Form + Zod. Single HTTP API client (`frontend/src/lib/api/client.ts`)
  using `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000/api/v1`),
  `credentials: "include"`, CSRF header fetched from `/auth/csrf/`.
  An in-memory demo adapter (`mockDb.ts`/`seed.ts`) exists **only** for unit tests.
- **Backend:** Django 5.x + DRF + SimpleJWT (cookie transport, HttpOnly access/
  refresh cookies, CSRF enforced for cookie-authenticated mutations).
  CamelCase JSON renderer/parser at the API boundary (`leap_backend/renderers.py`,
  `parsers.py`). Apps: accounts, administration, academics (stub), analytics,
  applications, notifications, opportunities, organizations (model only),
  placements, reports, supervision.
- **Database:** PostgreSQL; models are `managed=False` against the existing
  externally managed schema (16 protected tables, verified by
  `schema_compatibility.py` / `check_protected_schema`). `leap_backend.settings`
  is fail-closed without complete env config; `supabase_settings` adds the
  remote-host guard. No SQLite fallback anywhere.
- **Portals preserved:** landing page `/` with LEAP Administrator
  (`/admin/entry`), LEAP Coordinator (`/coordinator/entry`), and Student
  (`/student/entry`) portals, plus generic `/login`, `/register`, `/setup`.

## 3. Defects found and repaired

### Backend

1. **Initial-admin provisioning always 500s** — `ProvisionInitialAdminView`
   called an undefined `_enforce_cookie_csrf` helper. Added the helper
   (SessionAuthentication CSRF enforcement, matching `accounts/views.py`).
2. **Coordinator-permission PATCH broken** — update used the create serializer
   (requiring `coordinator_id` + `permission_code`) and called `.save()` on a
   plain serializer. Added `CoordinatorPermissionUpdateSerializer`
   (department only), a manual `perform_update`, explicit `update`/`partial_update`,
   and a `create` that returns the full read representation.
3. **Coordinator provisioning race + lost department** — the
   `coordinator_id = max+1` computation ran outside the transaction (collision
   risk), and the frontend's `staff_department` key was silently ignored
   (serializer field is `department`), creating coordinators with **no
   department scope**. Moved ID allocation inside the transaction under a
   `pg_advisory_xact_lock`; backend now accepts `department` or
   `staff_department`; frontend sends `department`.
4. **Missing permission tables caused opaque 500s** — `decide_account` and the
   account-approval list now fail closed with an actionable `403` /
   `AccountStateError` naming the required migration, instead of a raw
   `ProgrammingError`. Authorization is never bypassed.
5. **Administrator could approve pending students** via
   `set-account-status`, bypassing the coordinator workflow. Pending students
   are now rejected with 403 on that endpoint; suspension/reactivation of
   already-decided accounts is unchanged.
6. **Admin dashboard 403** — `DashboardView` had no administrator branch.
   Administrators now receive system-wide counts. (Organization role remains
   403: no organization↔membership linkage exists to scope safely.)
7. **Role check-constraint alignment** — `User.Meta` and the unmanaged
   `supabase_migrations` 0001 now list all five roles (`student`, `coordinator`,
   `supervisor`, `organization`, `admin`) matching `ROLE_CHOICES`. The live
   Supabase constraint still requires the owner-applied
   `ADMIN_ROLE_CONSTRAINT_MIGRATION.sql` (unmanaged models are unaffected by
   Django migration files).

### Frontend

8. **Entry-portal logins bounced to `/login`** — `/admin/entry`,
   `/coordinator/entry`, and `/student/entry` called `api.auth.login` directly,
   bypassing `AuthContext`, so route guards saw no user. All three now sign in
   through `useAuth().login` (and `logout` on wrong-role), preserving the
   existing portal design.
9. **Pending registration created a phantom session** — `AuthContext.register`
   stored the pending user as logged-in. It now only authenticates when the
   backend reports `authenticated !== false`.
10. **Admin payload mismatches (502s)** — the HTTP client expected snake_case
    keys for coordinator permissions and audit logs while the backend renderer
    emits camelCase. Mappings now read `coordinatorEmail`, `permissionCode`,
    `permissionName`, `grantedAt`, `grantedByEmail`, `actorEmail`, `actorRole`,
    `tableName`, `recordId`, `createdAt`; numeric coordinator IDs are coerced.
11. **Administrator adaptation crashed** — `adaptUser` required
    `organizationProfileId`, which the backend never sends, breaking admin
    login. The field is now optional (defaults to `""`).
12. **Department/programme calls hit nonexistent endpoints (404)** —
    `admin.departments/programmes/create*` now return the same professional
    503 as `reference.*`; pages display their error states. No tables were
    invented.
13. **Demo seed data shipped in the production bundle** — `client.ts` imported
    `ApiError` from `mockDb.ts`, dragging `seed.ts` (demo credentials) into
    client JS. `ApiError` now lives in `lib/api/errors.ts` (`mockDb` re-exports
    it for tests). Verified: no demo emails/passwords in `.next/static`.
14. **Password policy mismatch** — frontend registration allowed 8 characters;
    backend validators require 12+. Frontend schema now enforces 12 (tests updated).
15. Lint hygiene: removed unused imports in entry pages, `Tabs`, and the
    register page (0 errors; 9 pre-existing warnings remain, mostly unused
    parameters in the mock adapter's 503 stubs).

### Tests repaired/added

- `test_postgres_api`: harness now creates `permissions` /
  `coordinator_permissions` tables and grants workflow permissions in fixtures;
  added tests for unpermissioned coordinators, one-time setup, permission CRUD,
  department storage on provision, pending-approve guard, and admin dashboard.
- `client.contract.test.ts`: added admin adaptation without
  `organizationProfileId`, camelCase permission/audit mapping, and the 503
  department-catalog contract.

## 4. Files modified / created / removed

**Modified (audit repairs):** `backend/apps/administration/views.py`,
`backend/apps/accounts/{views,services,models,test_postgres_api}.py`,
`backend/apps/accounts/supabase_migrations/0001_initial.py`,
`backend/apps/analytics/views.py`, `frontend/src/lib/api/{client,mockDb}.ts`,
`frontend/src/lib/auth/AuthContext.tsx`,
`frontend/src/lib/validation/{schemas,schemas.test}.ts`,
`frontend/src/app/{admin,coordinator,student}/entry/page.tsx`,
`frontend/src/app/(auth)/register/page.tsx`, `frontend/src/components/ui/Tabs.tsx`,
`docs/api/frontend-backend-integration-matrix.md`, `README.md`, `.gitignore`,
`docs/database/COORDINATOR_PERMISSION_MIGRATION.sql` (identity column).

**Created:** `frontend/src/lib/api/errors.ts`, this report.

**Removed (proven obsolete, unreferenced):** root tooling artifacts
(`*.out`, `logfile`, `postgresql.conf`, `edit_config.ps1`, `enable_logging.ps1`,
`test_pgdata/` disposable cluster), superseded root agent reports
(`FINAL_ENGINEERING_REPORT.md`, `INVESTIGATION_REPORT.md` — substance preserved
in `docs/system-audit/`), and tracked output dumps
`frontend/{eslint_output,tsc_output}.txt` (`git rm`). `.gitignore` now excludes
these artifact classes. No source, migration, fixture, or asset files deleted.

## 5. API integration findings

Full matrix: `docs/api/frontend-backend-integration-matrix.md` (updated with the
2026-12-13 audit section). All live frontend operations map to existing backend
endpoints with matching methods/params/auth. Remaining intentional gaps:
organization self-service (no membership model), department/programme catalogs
(no tables), supervisor visits (no table) — all return professional 503/error
states; none fake success.

## 6. Authentication & security findings

- Cookie JWT (HttpOnly) + CSRF enforcement preserved; backend is the sole
  authorization authority (frontend guards are UX only).
- One-time, advisory-locked, atomic initial-admin provisioning verified
  (second attempt → 403).
- Coordinator approvals require granular permissions scoped by department;
  unpermissioned/missing-table cases fail closed (403, clear message).
- Admin self-status-change and pending-student direct approval blocked.
- No credentials in the repo: `.env` files are gitignored/untracked; secret scan
  of the diff is clean. Production bundle contains no demo credentials.
- `leap_backend.supabase_settings` verified to fail closed with
  `ImproperlyConfigured` when env config is incomplete. Note: local loopback
  URLs still default to `sslmode=require` — set `DB_SSLMODE=disable` for a
  local (non-TLS) PostgreSQL; documented for the handoff.

## 7. Test results (actual, 2026-12-13)

| Suite | Result |
|---|---|
| Frontend Vitest | **76 passed** (11 files) |
| Frontend `tsc --noEmit` | ✅ 0 errors |
| Frontend ESLint | ✅ 0 errors, 9 warnings (pre-existing mock-stub params) |
| Frontend production build | ✅ succeeds |
| Backend `manage.py check` | ✅ 0 issues |
| Backend CI suite (local PG 18) | **23 passed** — `test_postgres_api`, `test_api`, `applications.test_workflows`, `accounts.tests` |
| Live HTTP smoke (scratch DB) | ✅ setup→provision→login, coordinator provision+grants, register→pending-block→approve→login→me→logout (401 after), admin dashboard, pending-approve guard |
| `test_e2e_integration` | ⚠️ Manual-only (needs pre-applied schema); excluded from CI by design — **not run, not counted** |

## 8. Database readiness for the Supabase handoff

**Ready in code:** env-driven config (`DATABASE_URL` or discrete `DB_*`),
pooler-friendly settings, `check_protected_schema` verification command,
reconciliation/migration proposals under `docs/database/`.

**Blocked on the database owner (nothing was run against Supabase):**

1. Apply `ADMIN_ROLE_CONSTRAINT_MIGRATION.sql` (widens `users_role_check`).
2. Apply `COORDINATOR_PERMISSION_MIGRATION.sql` (creates permission tables +
   seeds catalog; `GENERATED ALWAYS AS IDENTITY` to match `check_protected_schema`),
   then grant coordinators `view_pending_students` / `approve_students` /
   `reject_students` — approvals fail closed until then.
3. Optionally apply `DEPARTMENT_PROGRAMME_MIGRATION.sql` /
   `ORGANISATION_MEMBERSHIP_MIGRATION.sql` before enabling those portals.
4. Run `python manage.py check_protected_schema` with
   `DJANGO_SETTINGS_MODULE=leap_backend.supabase_settings` and her `.env`.
5. Provision the first administrator (`/setup` or `provision_initial_admin`).

Step-by-step: `docs/database/supabase-connection-guide.md`.

## 9. Remaining issues / limitations

- Live Supabase integration **unverified** (no credentials) — do not treat
  local PostgreSQL results as production proof.
- Organization portal, department/programme catalogs, supervisor visits:
  backend functionality does not exist; UI handles 503 professionally.
- Supervisor accounts have no provisioning endpoint (pre-created rows only).
- `test_e2e_integration.py` remains a manual script requiring a pre-applied
  schema; consider retiring it in favour of `test_postgres_api`.
- ESLint warnings (9) are cosmetic.

## 10. Run commands

```powershell
# Frontend (frontend/)
npm install
$env:NEXT_PUBLIC_API_BASE_URL = "http://localhost:8000/api/v1"
npm run dev

# Backend (backend/) — local PostgreSQL only for development/testing
$env:DJANGO_SECRET_KEY = "<local-dev-secret>"
$env:DATABASE_URL = "postgres://postgres:<pass>@127.0.0.1:5432/<db>"
$env:DB_SSLMODE = "disable"
python manage.py runserver 127.0.0.1:8000
```

See `README.md` for the full local and Supabase handoff procedures.
