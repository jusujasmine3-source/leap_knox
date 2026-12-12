# Digital LEAP — Final Administrator Deployment Readiness Report

**Status: NOT PRODUCTION-READY.** Required database changes, administrator provisioning, and end-to-end PostgreSQL tests remain pending. This report is a read-only verification of completed implementation work only.

## 1. Features Implemented and Verified

### Backend (all verified via `manage.py check` and database-independent tests)

| Feature | Location | Verified |
|---|---|---|
| `provision_initial_admin` management command | `backend/apps/accounts/management/commands/provision_initial_admin.py` | Compiles; `manage.py check` passes |
| Administrator-only coordinator provisioning endpoint | `backend/apps/administration/views.py:72-120` (`CoordinatorProvisionView`) | `manage.py check` passes |
| `POST /api/v1/admin/coordinators/` | `backend/apps/administration/urls.py:17` | `manage.py check` passes |
| Administrator user listing (`GET /api/v1/admin/users/`) | `backend/apps/administration/views.py:20-30` (`AdminUserViewSet`) | `manage.py check` passes |
| Administrator account suspension/reactivation (`POST /api/v1/admin/users/{id}/set-account-status/`) | `backend/apps/administration/views.py:32-51` | `manage.py check` passes |
| Administrator supervisor listing (`GET /api/v1/admin/supervisors/`) | `backend/apps/administration/views.py:123-138` | `manage.py check` passes |
| Administrator audit log viewing (`GET /api/v1/admin/audit-logs/`) | `backend/apps/administration/views.py:160-170` | `manage.py check` passes |
| Existing student approval workflow (register → pending → coordinator queue → approve/reject → login gate) | `backend/apps/accounts/views.py`, `services.py` | Pre-existing; 6 database-independent tests pass |

### Frontend (all verified via ESLint, TypeScript, Vitest, and production build)

| Feature | Location | Verified |
|---|---|---|
| `api.admin.listUsers()` → `GET /api/v1/admin/users/` | `frontend/src/lib/api/client.ts:653-654` | Lint, typecheck, tests, build pass |
| `api.admin.setUserActive(id, active)` → `POST /api/v1/admin/users/{id}/set-account-status/` | `frontend/src/lib/api/client.ts:655-661` | Lint, typecheck, tests, build pass |
| `api.admin.departments()` → `unsupported("Department catalogs")` | `frontend/src/lib/api/client.ts:662` | Lint, typecheck, tests, build pass |
| `api.admin.programmes()` → `unsupported("Programme catalogs")` | `frontend/src/lib/api/client.ts:663` | Lint, typecheck, tests, build pass |
| Admin Users page (list, search, filter, activate/deactivate) | `frontend/src/app/admin/users/page.tsx` | Lint, typecheck, tests, build pass |
| Student account approval page (coordinator) | `frontend/src/app/coordinator/account-approvals/page.tsx` | Pre-existing; lint, typecheck, tests, build pass |

**Test results:**
- ESLint: clean (no warnings or errors)
- TypeScript `tsc --noEmit`: clean (no errors)
- Vitest: 65 passed, 0 failed (11 test files)
- `next build`: passed (45 routes generated)
- `manage.py check`: System check identified no issues (0 silenced)
- Backend database-independent tests: 6 passed, 0 failed

## 2. Features Implemented but Not Yet Tested Against PostgreSQL

The following backend features cannot be executed against the live Supabase database without explicit authorization, and no local PostgreSQL is available in this environment:

| Feature | Blocker |
|---|---|
| `provision_initial_admin` command (creates admin user row) | `users_role_check` constraint rejects `role='admin'`; no local PostgreSQL |
| `CoordinatorProvisionView` (creates coordinator user + profile rows) | `users_role_check` constraint rejects `role='coordinator'` inserts (already permitted) but no local PostgreSQL to run against |
| `AdminUserViewSet` list/filter/search | No local PostgreSQL |
| `set-account-status` action | No local PostgreSQL |
| `AdminSupervisorViewSet` | No local PostgreSQL |
| `AdminAuditLogViewSet` | No local PostgreSQL |
| Existing student approval workflow end-to-end | No local PostgreSQL |

**Cannot execute:** `python manage.py test apps.accounts.test_postgres_api` — requires local PostgreSQL or Docker Desktop (documented as BLOCKED in `docs/backend-validation-status.md`).

## 3. Missing Frontend Functionality

The following backend endpoints have **no frontend UI**:

| Missing Feature | Backend Endpoint | Frontend Status |
|---|---|---|
| Create LEAP coordinator | `POST /api/v1/admin/coordinators/` | **No frontend screen** — gap documented |
| View academic supervisors (admin) | `GET /api/v1/admin/supervisors/` | **No frontend screen** — gap documented |
| View audit logs (admin) | `GET /api/v1/admin/audit-logs/` | **No frontend screen** — gap documented |
| Department management | None (backend endpoint not implemented) | `api.admin.departments()` returns `unsupported("Department catalogs")` |
| Programme management | None (backend endpoint not implemented) | `api.admin.programmes()` returns `unsupported("Programme catalogs")` |

The Admin Users page (`frontend/src/app/admin/users/page.tsx`) is the only administrator UI screen implemented. It supports listing all users, searching by name/email, and activating/deactivating accounts. Coordinator creation, supervisor management, and audit log viewing have backend endpoints but no corresponding frontend pages.

## 4. Database Changes Requiring Approval

**No migrations were run. No SQL was executed against any database.** The following changes require explicit database-owner approval before the system can function:

| Change | Table/Constraint | SQL Intent | Approval Required |
|---|---|---|---|
| Expand `users_role_check` | `users` | `ALTER TABLE users DROP CONSTRAINT users_role_check; ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('student','coordinator','supervisor','organization','admin'));` | **Yes — blocks admin and coordinator creation** |
| Additive `departments` table | New table | `CREATE TABLE departments (...)` | Proposed — not approved |
| Additive `programmes` table | New table | `CREATE TABLE programmes (...)` | Proposed — not approved |
| Additive `organisation_memberships` table | New table | `CREATE TABLE organisation_memberships (...)` | Proposed — not approved |

**Constraint:** The existing Supabase database must not be modified without explicit authorization. No migration files were created for these changes.

## 5. Exact Steps for Initial Administrator Provisioning

**Prerequisite:** The `users_role_check` constraint on the `users` table must be expanded to permit `role='admin'` through an approved schema-change plan.

**Step 1 — Configure environment variables (do not commit):**

```powershell
# In backend/.env (gitignored, never committed):
$env:LEAP_INITIAL_ADMIN_EMAIL = "admin@leap-university.edu"
$env:LEAP_INITIAL_ADMIN_PASSWORD = "<strong-random-password>"
```

**Step 2 — Run the provisioning command:**

```powershell
cd backend
python manage.py provision_initial_admin
```

**Security properties of the command:**
- Credentials come from environment variables or `--email`/`--password` CLI arguments only (never hardcoded)
- Password is validated against Django's password validators (`validate_password`)
- Refuses to run if an administrator already exists (duplicate protection; `--force` for recovery only)
- Creates the admin with `account_status="approved"` and `role="admin"`
- Writes an audit log entry (`action="admin_provisioned"`)
- Does not create coordinator or supervisor accounts

## 6. Exact Steps for Creating Departmental Coordinators

**Prerequisite:** An initial administrator account must exist and be authenticated (admin role, `account_status="approved"`).

**Step 1 — Administrator provisions coordinator via API:**

```http
POST /api/v1/admin/coordinators/
Authorization: (session cookie with admin JWT)
Content-Type: application/json

{
  "email": "coordinator@leap-university.edu",
  "password": "<strong-random-password>",
  "full_name": "Samuel Conteh",
  "department": "Computer Science"
}
```

**Security properties:**
- Endpoint requires `request.user.role == "admin" && request.user.is_active` (administrator-only)
- Email uniqueness is validated
- Password is validated against Django's password validators
- `coordinator_id` is auto-generated in the reserved range (905010000–905019999)
- `staff_department` is stored on the `CoordinatorProfile`
- Audit log entry written (`action="coordinator_provisioned"`)
- Coordinator account is created with `account_status="approved"` (no pending approval needed for staff)

**Step 2 — Coordinator departmental restriction (already enforced in existing code):**

The existing `decide_account()` service (`backend/apps/accounts/services.py:63-72`) enforces that a coordinator can only approve/reject students whose `student_profile.department` matches the coordinator's `staff_department`. No student can bypass this.

## 7. Remaining Security and Deployment Risks

| Risk | Severity | Mitigation Status |
|---|---|---|
| `users_role_check` constraint blocks `admin`/`organization` roles | Critical | Documented; requires approved schema change |
| No frontend screen for coordinator creation | High | Backend endpoint exists; frontend gap documented |
| No frontend screen for supervisor management | Medium | Backend endpoint exists; frontend gap documented |
| No frontend screen for audit log viewing | Medium | Backend endpoint exists; frontend gap documented |
| No local PostgreSQL available for end-to-end testing | High | Cannot verify admin provisioning, coordinator creation, or student approval against real database |
| Password reset email delivery not configured | Medium | Returns 503 until `EMAIL_HOST`/`DEFAULT_FROM_EMAIL`/`PASSWORD_RESET_URL` are set |
| `DJANGO_ALLOW_REMOTE_DATABASE=true` required for Supabase host | High | Must be set in `.env` for non-loopback database connections |
| No coordinator frontend UI means coordinators cannot be created through the portal | High | Administrator must use API directly until frontend is built |
| `NotFound` and `timezone` imports unused in `administration/views.py` | Low | Dead imports; do not affect functionality |
| `settings` import unused in `provision_initial_admin.py` | Low | Dead import; does not affect functionality |

**Security confirmations:**
- ✅ No public administrator registration exists
- ✅ Students cannot select their own role (`RegisterSerializer.to_internal_value()` rejects client-supplied `role`)
- ✅ No hardcoded administrator passwords
- ✅ Duplicate administrator creation prevented
- ✅ Administrator privileges enforced by backend (`AdminUserViewSet.get_queryset()` checks `role == "admin" && is_active`)
- ✅ Account suspension/reactivation supported with audit logging
- ✅ Departmental authorization enforced for coordinator student approvals (`decide_account()` checks `staff_department` matching)
- ✅ No passwords or secrets exposed in frontend code, logs, or Git history (`.env` is gitignored)
- ✅ Students cannot bypass approval — `LoginView` and `CookieJWTAuthentication.get_user()` both check `account_status == "approved"`

## 8. Final Readiness Assessment

**NOT PRODUCTION-READY.**

### Blocking items (must be completed before production):

1. **Database schema change:** Expand `users_role_check` to permit `admin` and `organization` roles — requires explicit database-owner approval and migration plan. Without this, no administrator account can exist.

2. **Administrator provisioning:** Run `python manage.py provision_initial_admin` with `LEAP_INITIAL_ADMIN_EMAIL` and `LEAP_INITIAL_ADMIN_PASSWORD` set — only after step 1.

3. **End-to-end PostgreSQL testing:** Run `python manage.py test apps.accounts.test_postgres_api apps.accounts.test_api apps.applications.test_workflows apps.accounts.tests --settings=leap_backend.test_settings` against an isolated local PostgreSQL database. Currently blocked — no local PostgreSQL or Docker Desktop available.

4. **Frontend gaps:** Build UI screens for coordinator creation, supervisor management, and audit log viewing, or document that these are API-only features.

### Non-blocking items:

5. **Email delivery:** Configure `EMAIL_HOST`, `DEFAULT_FROM_EMAIL`, `PASSWORD_RESET_URL` for password reset functionality.

6. **Production environment variables:** Set `DJANGO_SETTINGS_MODULE=leap_backend.supabase_settings`, `DJANGO_DEBUG=false`, production `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, and exact `CORS_ALLOWED_ORIGINS`/`CSRF_TRUSTED_ORIGINS` for deployment.

### Files changed (not committed):

| File | Change |
|---|---|
| `backend/.env.example` | Documented `LEAP_INITIAL_ADMIN_EMAIL` / `LEAP_INITIAL_ADMIN_PASSWORD` |
| `backend/apps/administration/urls.py` | Registered coordinator provisioning, supervisor, and audit-log endpoints |
| `backend/apps/administration/views.py` | Added `CoordinatorProvisionView`, `AdminSupervisorViewSet`, `AdminAuditLogViewSet` |
| `frontend/src/lib/api/client.ts` | Connected admin API methods to real backend endpoints |

### Files created (not committed):

| File | Purpose |
|---|---|
| `backend/apps/accounts/management/commands/provision_initial_admin.py` | Initial administrator provisioning command |
| `docs/ADMINISTRATOR_INVESTIGATION_REPORT.md` | Phase 1 investigation report |

### Gitignored (on disk, not committed):

| File | Purpose |
|---|---|
| `backend/.env` | Completed with `DJANGO_DEBUG`, `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, `DJANGO_ALLOW_REMOTE_DATABASE`, CORS/CSRF origins, cookie settings |
