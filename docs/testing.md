# Validation commands

## Frontend

From `frontend\`:

```powershell
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd test -- --reporter=default
npm.cmd run build
```

Most recent results: TypeScript passed with zero errors; ESLint passed; 65
frontend tests passed and none failed; the production build passed. Vitest
prints an existing Vite configuration warning about `__dirname`; it does not
fail the test suite.

## Backend

Run from `DIGITAL-LEAP\backend\`. The local test settings require the three
explicit connection values below and reject any mismatch:

```powershell
$env:DIGITAL_LEAP_TEST_DATABASE_HOST = "127.0.0.1"
$env:DIGITAL_LEAP_TEST_DATABASE_PORT = "5432"
$env:DIGITAL_LEAP_TEST_DATABASE_NAME = "digital_leap_test"
python manage.py check --settings=leap_backend.test_settings
```

The test settings module is standalone: it intentionally loads no production
Supabase configuration and uses no SQLite fallback. Its database engine is
PostgreSQL.
Do not omit `--settings=leap_backend.test_settings`; the default project
settings are not for local testing.

```powershell
$env:DIGITAL_LEAP_TEST_DATABASE_HOST = "127.0.0.1"
$env:DIGITAL_LEAP_TEST_DATABASE_PORT = "5432"
$env:DIGITAL_LEAP_TEST_DATABASE_NAME = "digital_leap_test"
python manage.py test apps.accounts.test_postgres_api --settings=leap_backend.test_settings
```

`manage.py test` uses Django's default temporary database name
`test_digital_leap_test` and can create that database. Do not run the test
command until creation of the local test database has been explicitly approved.
No database was created and no migrations were run for this setup.

Do not run backend tests against SQLite or Supabase. See
[`backend-validation-status.md`](./backend-validation-status.md) for the API
inventory, permission matrix, and detailed blockers.
