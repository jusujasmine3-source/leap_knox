# Database Audit

## Status

- Model source inspection: COMPLETED
- Local database operations: NOT VERIFIED
- PostgreSQL test suite: BLOCKED
- Supabase connection: NOT VERIFIED
- Protected-schema comparison: NOT VERIFIED
- Migration execution: NOT RUN

## Safety Findings

- Default settings refuse non-loopback database hosts unless explicitly selected.
- Test settings enforce loopback hosts and the `digital_leap_test` database-name pattern.
- Supabase settings and migration modules are separated from local test settings.
- No production data or Supabase migration was touched.

## Attempted PostgreSQL Verification

The dedicated suite was attempted with the default test settings. It failed before test execution because the PostgreSQL connection at `127.0.0.1:5432` had no password supplied.

Docker and `postgres` executables were not found in `PATH`.

## Schema Risks

- Legacy UUID migrations may be incompatible with the protected domain schema in local settings.
- Existing source changes expand the user role choices, but the live database constraint must approve organization/admin roles first.
- Domain models are unmanaged and depend on externally owned tables.
