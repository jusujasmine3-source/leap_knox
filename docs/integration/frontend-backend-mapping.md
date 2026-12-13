# Frontend-Backend Mapping

## Authentication

- Login: `POST /api/v1/auth/login/`
- Register: `POST /api/v1/auth/register/`
- Current user: `GET /api/v1/auth/me/`
- Refresh: `POST /api/v1/auth/refresh/`
- Logout: `POST /api/v1/auth/logout/`
- Password reset: `POST /api/v1/auth/password-reset/` and confirm endpoint.

## Core Workflows

- Student profiles: `/api/v1/students/`
- Coordinator supervisors: `/api/v1/supervisors/`
- Account approvals: `/api/v1/account-approvals/`
- Opportunities: `/api/v1/opportunities/`
- Applications: `/api/v1/applications/`
- Placements: `/api/v1/placements/`
- Reports: `/api/v1/reports/`
- Evaluations: `/api/v1/evaluations/`
- Attendance: `/api/v1/attendance/`
- Notifications: `/api/v1/notifications/`
- Analytics: `/api/v1/analytics/dashboard/`

## HTTP Integration Status

The centralized frontend HTTP adapter exists and maps the supported endpoints. Unsupported HTTP features currently fail explicitly with `503`, including department/programme catalogs, organization memberships, organization application access, and administrator management.

## Switch to HTTP Mode

Set `NEXT_PUBLIC_API_MODE=http` and `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1` in `frontend/.env.local`. The Django backend must be running and have a verified database.
