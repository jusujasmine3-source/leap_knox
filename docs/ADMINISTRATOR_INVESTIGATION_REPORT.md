# DIGITAL LEAP — Administrator & Student Account Approval Investigation Report

**Phase 1 — Inspection before modification.** No code changes were made during this phase.

## 1. Scope inspected

- `backend/apps/accounts/` — models, views, urls, serializers, permissions, authentication, services, management commands, migrations, supabase_migrations, tests
- `backend/apps/administration/` — models, views, urls, admin, tests
- `backend/leap_backend/` — settings, supabase_settings, test_settings, urls, health
- `frontend/src/lib/auth/AuthContext.tsx`
- `frontend/src/lib/api/client.ts` (HTTP + mock adapter), `mockDb.ts`, `seed.ts`
- `frontend/src/lib/types/models.ts`
- `frontend/src/app/admin/users/page.tsx`
- `frontend/src/app/coordinator/account-approvals/page.tsx`
- `docs/database-integration-blueprint.md`, `docs/final-target-system-architecture.md`
- `backend/leap_backend/test_settings.py`, `apps/accounts/test_migrations/`

## 2. Findings

### 2.1 Why administrator provisioning is blocked

**Two independent blocks:**

1. **Code-level block** — `backend/apps/accounts/models.py:27-31`: `UserManager.create_superuser()` explicitly raises `ValueError("Administrator provisioning is blocked until the approved database role constraint change is applied.")`. There is no management command or API endpoint to create the initial LEAP administrator.

2. **Database-level block** — `backend/apps/accounts/models.py:72-74` and `backend/apps/accounts/supabase_migrations/0001_initial.py:66-68`: the `users_role_check` PostgreSQL check constraint restricts `users.role` to `("student", "coordinator", "supervisor")`. The values `admin` and `organization` are defined in the Django model `ROLE_CHOICES` (models.py:35-41) and in the frontend `Role` union (`frontend/src/lib/types/models.ts:9-14`), but any insert with `role='admin'` will be rejected by the database.

**Result:** No initial LEAP Administrator account exists anywhere — not in the database, not in seed data, not creatable through any code path.

### 2.2 PostgreSQL constraints preventing administrator accounts

| Constraint | Location | Allowed values | Blocks |
|---|---|---|---|
| `users_role_check` | `apps/accounts/models.py:72-74` | student, coordinator, supervisor | admin, organization |
| `users_account_status_check` | `apps/accounts/models.py:76-79` | pending, approved, rejected, suspended | — |

The `admin` role cannot be inserted into `users` until the check constraint is expanded through an explicitly approved schema-change plan. No migration may be run against the existing Supabase database without authorization.

### 2.3 Coordinator registration and provisioning

- **No public coordinator registration** exists. `RegisterSerializer.to_internal_value()` (serializers.py:86-89) rejects any client-supplied `role` field with `"Role is assigned by the server."`
- `register_student()` (services.py:42-59) always creates with `role="student"`, `account_status="pending"`.
- **No coordinator creation endpoint** exists in `apps/accounts/views.py`, `apps/administration/views.py`, or their URL configs.
- The `AdminUserViewSet` (administration/views.py:19-50) is read-only for listing users and supports `set-account-status`, but cannot create coordinators or supervisors.
- A `coordinator_profile` row must be created alongside a `users` row for coordinator authorization to work (services.py `decide_account` checks `coordinator_profile.staff_department`).

### 2.4 Student approval workflow — end-to-end status

| Step | Backend | Frontend (mode=http) | Status |
|---|---|---|---|
| Student registers → pending | `register_student()` creates user+profile with `account_status="pending"` | `api.auth.register()` → `/auth/register/` | Works |
| Pending login rejected | `LoginView` (views.py:113) rejects `account_status != "approved"` | `api.auth.login()` → 403 | Works |
| Pending student in dept queue | `AccountApprovalView.get()` filters by coordinator department | `api.accountApprovals.listPending()` → `/account-approvals/` | Works |
| Coordinator approves/rejects | `AccountApprovalView.post()` → `decide_account()` enforces dept scope | `api.accountApprovals.decide()` → POST `/account-approvals/` | Works |
| Approved student gains access | `LoginView` + `CookieJWTAuthentication.get_user()` check `is_active` | `api.auth.login()` → cookies set | Works |
| Rejected/suspended login rejected | Same `account_status != "approved"` guard | 403 | Works |

**The backend student approval workflow is complete and the frontend is already connected when `NEXT_PUBLIC_API_MODE=http`.** The in-memory mock adapter (`mockDb.ts:627-647`) throws 503 for account approvals, but that is a demo-only limitation.

### 2.5 Missing or disconnected administrator API endpoints

`frontend/src/lib/api/client.ts:652-657` — all four admin methods return `unsupported()`:

| Frontend method | Backend endpoint exists? | Status |
|---|---|---|
| `admin.listUsers()` | `AdminUserViewSet` at `/api/v1/admin/users/` (administration/urls.py:5) | **Disconnected** — frontend returns `unsupported("Administrator user management")` |
| `admin.setUserActive()` | `AdminUserViewSet.set-account-status` at `/api/v1/admin/users/{id}/set-account-status/` | **Disconnected** — frontend returns `unsupported("Administrator account management")` |
| `admin.departments()` | No backend endpoint | Missing |
| `admin.programmes()` | No backend endpoint | Missing |

**Missing entirely (no backend endpoint):**
- Initial administrator provisioning (no management command, no API)
- Coordinator creation (no endpoint)
- Coordinator department assignment (no endpoint)
- Supervisor management (no endpoint)
- Audit log viewing (no endpoint)

### 2.6 Frontend/backend role definitions

| Layer | Roles defined |
|---|---|
| Frontend `Role` type | student, coordinator, supervisor, organization, admin |
| Backend `User.ROLE_CHOICES` | student, coordinator, supervisor, organization, admin |
| PostgreSQL `users_role_check` | student, coordinator, supervisor only |

**Mismatch:** `organization` and `admin` roles exist in Django model code and frontend types but are rejected by the database check constraint. The frontend `adaptUser()` (client.ts:202-265) accepts all 5 roles from API responses, but the database will never store `admin` or `organization`.

### 2.7 Existing student registrations — approval without data loss

**Yes.** `decide_account()` (services.py:62-95) only:
- Updates `account_status` and `updated_at` on the `users` row
- Creates an `AccountApproval` record
- Writes an `AuditLog` entry

No profile data, application data, or other related records are modified or deleted. Existing pending student registrations can be approved/rejected safely.

## 3. Root causes

1. **`users_role_check` constraint excludes `admin` and `organization`** — no administrator account can exist in the database.
2. **`create_superuser()` is explicitly blocked** — no code path creates the initial admin.
3. **No admin provisioning mechanism** — no management command, no API endpoint, no environment-variable-driven bootstrap.
4. **Frontend admin API methods are stubbed** — `client.ts` returns `unsupported()` for all admin operations; the backend `AdminUserViewSet` exists but is never called.
5. **No coordinator creation endpoint** — coordinators cannot be provisioned through the API.
6. **`.env` was missing required Django settings** — `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, `DJANGO_ALLOW_REMOTE_DATABASE` were absent, causing `ImproperlyConfigured` when `DEBUG=false` or when connecting to the non-loopback Supabase host.

## 4. Proposed database changes

**NOT APPROVED for execution — requires explicit schema-change approval:**

| Change | Table/Constraint | Reason |
|---|---|---|
| Expand `users_role_check` | `users` | Add `admin` and `organization` to permitted role values so administrator accounts can exist. |
| Additive `departments` table | New | Department reference data for coordinator department scoping and administration UI. |
| Additive `programmes` table | New | Programme reference data linked to departments. |
| Additive `organisation_memberships` table | New | User-to-organization relationship for organization accounts. |

**Constraint:** None of these may be applied to the existing Supabase database without explicit approval and a migration plan. The investigation does not modify any database schema.

## 5. Implementation approach (planned, not yet executed)

- **Phase 2:** Create `backend/apps/accounts/management/commands/provision_initial_admin.py` — reads `LEAP_INITIAL_ADMIN_EMAIL` / `LEAP_INITIAL_ADMIN_PASSWORD` from env, rejects duplicates, creates admin with `account_status="approved"`, writes audit log. Will succeed against the database only after the `users_role_check` constraint is expanded through approved schema change.
- **Phase 3:** Connect `frontend/src/lib/api/client.ts` admin methods to the existing `AdminUserViewSet` endpoints (`/api/v1/admin/users/` and `/api/v1/admin/users/{id}/set-account-status/`). Add coordinator creation endpoint in `apps/administration/views.py`.
- **Phase 4:** Student approval workflow already works end-to-end; no backend changes needed. Frontend already connects when `mode=http`.
- **Phase 5:** Run backend `manage.py check`, frontend lint, typecheck, tests, and production build.
