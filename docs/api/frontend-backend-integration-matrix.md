# Frontend-Backend Integration Matrix

| Frontend functionality | Django endpoint | Database operation | Status |
|---|---|---|---|
| Login | `POST /api/v1/auth/login/` | Read `users` and profile | HTTP adapter implemented; live verification pending |
| Registration | `POST /api/v1/auth/register/` | Insert `users` and `student_profiles` | HTTP adapter implemented; live verification pending |
| Current session | `GET /api/v1/auth/me/` | Read current `users` profile | HTTP adapter implemented; live verification pending |
| Refresh/logout | `POST /auth/refresh/`, `POST /auth/logout/` | JWT blacklist/account state | HTTP adapter implemented; live verification pending |
| User/student profile | `GET/PATCH /api/v1/students/{id}/` | Read/update protected profile | Implemented; live DB verification pending |
| Opportunities | `GET /api/v1/opportunities/` | Read `internships` and `organisations` | Implemented; live DB verification pending |
| Applications | `GET/POST /api/v1/applications/` | Read/insert protected application rows | Implemented; live DB verification pending |
| Application review/withdraw | Action endpoints under `/applications/{id}/` | Update application state | Implemented; live DB verification pending |
| Placements | `GET/POST /api/v1/placements/` | Read/insert placement rows | Implemented; live DB verification pending |
| Supervisor assignment | `/placements/{id}/assign-supervisor/` | Update placement supervisor | Implemented; live DB verification pending |
| Reports | `GET/POST /api/v1/reports/` | Read/insert report rows | Implemented; live DB verification pending |
| Evaluations | `GET/POST/PATCH /api/v1/evaluations/` | Read/insert/update evaluation rows | Implemented; live DB verification pending |
| Attendance | `GET/POST /api/v1/attendance/` | Read/insert attendance rows | Implemented; live DB verification pending |
| Notifications | `/api/v1/notifications/` | Read/update notification rows | Implemented; live DB verification pending |
| Analytics | `/api/v1/analytics/dashboard/` | Aggregate protected tables | Implemented; live DB verification pending |
| Account approvals | `/api/v1/account-approvals/` | Read/update users and approval records | Implemented; live DB verification pending |
| Organizations | No supported live organization endpoint | Protected schema relationship unavailable | Frontend explicitly returns 503; not verified |
| Administration | `/api/v1/admin/users/` only | User status/role constraint | Source implemented; live schema/role approval pending |
| Departments/programmes | No live endpoint | No protected catalog mapping | Frontend explicitly returns 503 |
| Supervision visits | No live endpoint | No protected visit table | Not implemented |

## Audit update — 2026-12-13

The following contract defects were found and repaired (see
`docs/system-audit/final-engineering-report-2026-12-13.md`):

| Frontend operation | Backend endpoint | Method | Authentication | Status |
|---|---|---|---|---|
| Initial administrator setup status/provision | `/api/v1/admin/setup/status/`, `/api/v1/admin/setup/provision/` | GET/POST | Public status; one-time provision + CSRF | **Verified** on local PostgreSQL (setup was 500 due to a missing CSRF helper — fixed) |
| Coordinator permission list/grant/update/revoke | `/api/v1/admin/coordinator-permissions/` | GET/POST/PATCH/DELETE | Admin + CSRF | **Verified** on local PostgreSQL (frontend camelCase mapping and backend PATCH handler fixed) |
| Audit logs | `/api/v1/admin/audit-logs/` | GET | Admin | **Verified** on local PostgreSQL (frontend camelCase mapping fixed) |
| Admin dashboard | `/api/v1/analytics/dashboard/` | GET | Admin | **Verified** — administrators now receive system-wide counts (previously 403) |
| Admin user status change | `/api/v1/admin/users/{id}/set-account-status/` | POST | Admin + CSRF | **Verified** — pending students can no longer be approved through this endpoint (coordinator workflow only) |
| Department/programme catalogs | *(nonexistent)* | — | — | Frontend returns 503 professionally; implement only after the database owner approves `docs/database/DEPARTMENT_PROGRAMME_MIGRATION.sql` |
| Entry-portal logins (`/admin/entry`, `/coordinator/entry`, `/student/entry`) | `/api/v1/auth/login/` | POST | Public + CSRF | **Verified** — portals now sign in through the shared auth context so route guards keep the session (previously bounced to `/login`) |

All other rows above remain "implemented; live Supabase verification pending"
because the original developer's Supabase credentials were not available during
this audit. Local PostgreSQL verification does **not** imply the production
Supabase schema already matches.
