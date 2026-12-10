# API Endpoint Inventory

All routes are below `/api/v1/` unless otherwise noted.

## Authentication

- `GET /auth/csrf/`
- `POST /auth/login/`
- `POST /auth/register/`
- `GET /auth/me/`
- `POST /auth/logout/`
- `POST /auth/refresh/`
- `POST /auth/password-reset/`
- `POST /auth/password-reset/confirm/`
- `POST /auth/activate/` — implementation boundary: no live verification state in the protected schema

## Accounts and Approvals

- `GET/PATCH /students/` and `/students/{id}/`
- `GET /supervisors/` and `/supervisors/{id}/`
- `GET/POST /account-approvals/`

## Business Resources

- Read-only `GET /opportunities/` and `/opportunities/{id}/`
- `GET/POST /applications/`, `/applications/{id}/withdraw/`, `/applications/{id}/review/`
- `GET/POST /placements/`, `/placements/{id}/assign-supervisor/`
- `GET/POST /reports/`, `/reports/{id}/review/`
- `GET/POST/PATCH /evaluations/` and `/evaluations/{id}/`
- `GET/POST /attendance/`
- `GET /notifications/`, mark-read and mark-all-read actions
- `GET /analytics/dashboard/`
- `GET /admin/users/` — live role/schema support is not approved

## Documentation and Health

- `GET /health/`
- `GET /api/health/`
- `GET /api/v1/schema/`
- `GET /api/v1/docs/`
