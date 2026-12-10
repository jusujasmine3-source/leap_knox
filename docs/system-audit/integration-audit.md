# Frontend-Backend Integration Audit

## Status

- Mock mode browser login/dashboard/logout: WORKING
- Attendance HTTP requirement: IDENTIFIED
- HTTP mode live communication: BLOCKED
- Cookie/CSRF/refresh integration: BLOCKED

## Findings

- The frontend API boundary supports either mock or HTTP mode.
- Development defaults to mock mode.
- Production defaults to HTTP mode.
- The attendance mock adapter explicitly rejects backend-only operations.
- Existing mock login/logout behavior works in the browser.

## Integration Blockers

- No running PostgreSQL-backed Django server.
- No live frontend `.env.local` HTTP integration run.
- No real registration, login, refresh, logout, CRUD, or role-scoped request verification.
