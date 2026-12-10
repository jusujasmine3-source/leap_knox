# API Audit

## Implemented Endpoint Areas

- `/api/v1/auth/*`
- `/api/v1/students/*`
- `/api/v1/supervisors/*`
- `/api/v1/account-approvals/`
- `/api/v1/opportunities/*`
- `/api/v1/applications/*`
- `/api/v1/placements/*`
- `/api/v1/reports/*`
- `/api/v1/evaluations/*`
- `/api/v1/attendance/*`
- `/api/v1/notifications/*`
- `/api/v1/analytics/dashboard/`
- `/api/v1/admin/users/`
- `/health/` and `/api/health/`
- `/api/v1/schema/` and `/api/v1/docs/`

## Contract Controls

- CamelCase frontend payloads are transformed at the API boundary.
- Cookie-authenticated unsafe requests require a CSRF token.
- The HTTP client follows same-origin paginated `next` links.
- Cross-origin pagination links are rejected.
- 401 responses trigger refresh once, except authentication paths.

## Verification Status

- Route registration: source-inspected and Django system check passed.
- Valid/invalid HTTP requests: NOT live-verified without PostgreSQL.
- Authorization matrix: implementation inspected; live role tests BLOCKED.
- Frontend HTTP contract tests: 65 unit tests include API contract coverage.
- Live endpoint behavior: BLOCKED.

## Known Contract Boundaries

- Organization account registration and organization workflow APIs are unavailable or unsupported by the protected schema.
- Admin role/API support is not verified against a live database constraint.
- Private file upload/delivery and supervision visits are not implemented.
