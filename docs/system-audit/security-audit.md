# Security Audit

## Status

- Source controls: IMPLEMENTED
- Live authentication: NOT VERIFIED
- Live authorization: NOT VERIFIED
- Secret/database exposure: NO SECRETS COMMITTED OR EXPOSED
- Critical live vulnerabilities: UNDETERMINED until database/API testing

## Implemented Controls

- Password hashing via Django auth infrastructure.
- Cookie JWT access/refresh design.
- HttpOnly refresh and access cookies.
- CSRF checks for unsafe write requests.
- CORS allowlist and credential support.
- Default IsAuthenticated permission.
- Throttling for anonymous and authenticated requests.
- Role-scoped backend querysets and services.
- Remote database host refusal in local settings.
- Production security headers and HTTPS redirect settings.

## Known Risks

- Live cookie behavior across frontend/API origins is untested.
- Password-reset delivery is unavailable unless email settings are configured.
- Admin/organization roles may be source-visible without live database support.
- Frontend route guards are UX controls only and cannot be used as authorization.

## Severity Assessment

- Critical: live authorization and role constraints remain unverified.
- High: PostgreSQL/Supabase integration cannot be validated.
- Medium: password reset and email activation are explicitly limited.
- Low: mock/demo credentials must never be enabled in production.
