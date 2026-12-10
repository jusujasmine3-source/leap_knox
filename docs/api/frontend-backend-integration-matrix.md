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
