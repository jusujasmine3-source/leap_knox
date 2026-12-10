# Known Issues

## Database and Supabase

- Live credentials are not present, so Supabase connection status is blocked.
- No live schema reconciliation has been performed.
- No Supabase read/write tests have been performed.

## Backend Scope

- Organization role/account/membership data is not mapped to an approved live schema relationship.
- Department and programme reference workflows remain unsupported.
- Administrator user management remains unsupported against the historical role constraint.
- Supervision visits and private file delivery need approved schema support.
- Password reset requires outbound email configuration.

## Verification

- Mock frontend workflows have not been replaced for unsupported backend features.
- Live HTTP/Cookie/CSRF/refresh testing is blocked until Django has a verified PostgreSQL database.
