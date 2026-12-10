# Outstanding Issues

## Blocked

- Provision a disposable local PostgreSQL instance.
- Run PostgreSQL API and permission suites.
- Validate protected database schema against approved metadata.
- Test live Supabase readiness without writing production data.
- Test HTTP frontend-backend login, CSRF, refresh, logout, and CRUD.
- Test organization/admin role database compatibility.

## Known Limitations

- Attendance is unavailable in mock mode and requires HTTP mode.
- Supervision visits are not implemented.
- Organization management is unavailable against the protected schema.
- Private report-file upload/delivery is unavailable.
- Password reset requires outbound email configuration.
- Administrator workflows depend on database role approval.

## Verification Gap

Direct protected-route reload behavior should be tested again in authenticated HTTP mode with real cookies.
