# Digital LEAP Django Backend

## Settings separation and protected database safety

Three settings modules exist, and they must never be confused:

| Settings module | Purpose | Database |
|---|---|---|
| `leap_backend.settings` | Local development (default for `manage.py`, `wsgi.py`, `asgi.py`) | Loopback PostgreSQL only |
| `leap_backend.test_settings` | Automated tests | Disposable loopback `test_digital_leap_test` only |
| `leap_backend.supabase_settings` | Authorized deployment only | Explicitly selected remote database |

The 14 existing domain tables are mapped as unmanaged Django models. Supabase
is protected: do not run migrations, tests, schema inspection, or writes against
the live database.

`leap_backend.settings` fails closed: if `DATABASE_URL` (or `POSTGRES_HOST`)
points to a non-loopback host it raises `ImproperlyConfigured` with setup
guidance, unless a remote database was selected explicitly — either by choosing
`leap_backend.supabase_settings` (`DJANGO_SETTINGS_MODULE` or `--settings`) or
by setting `DJANGO_ALLOW_REMOTE_DATABASE=true` in an authorized deployment
environment. A plain `runserver` or `migrate` can therefore never silently
connect to Supabase. The legacy migration set under `leap_backend.settings`
also contains older UUID-based domain models and must not be used to migrate
any shared database; `leap_backend.supabase_settings` disables those legacy
migrations and maps only the existing tables.

## Local development setup

1. Create your local environment file from the template (never commit it;
   `.env` is gitignored):

   ```powershell
   Copy-Item .env.example .env
   ```

2. Generate a development secret key and paste it into `.env` in place of the
   placeholder:

   ```powershell
   python -c "import secrets; print(secrets.token_urlsafe(50))"
   ```

3. Create a local PostgreSQL database and point `DATABASE_URL` at loopback
   only, for example `postgresql://postgres:<password>@127.0.0.1:5432/digital_leap_dev`
   with `DB_SSLMODE=disable` for a local non-TLS server:

   ```sql
   CREATE DATABASE digital_leap_dev;
   ```

   Do not use a Supabase connection string in a development `.env`.

4. Validate configuration (a system check does not open a database
   connection) and run the server:

   ```powershell
   python manage.py check
   python manage.py runserver 127.0.0.1:8000
   ```

   The API requires a PostgreSQL instance populated with an approved,
   schema-compatible database. Do not run `migrate` to create the protected
   domain tables.

A normal system check requires real Supabase or other approved PostgreSQL
configuration. SQLite is disabled for normal and test application startup.
Do not use an empty database configuration to bypass this safety check.

```powershell
python manage.py check
```

## PostgreSQL test suite

Backend API/permission tests require a disposable local PostgreSQL database
and their own strict settings. Set the three variables used by
`leap_backend.test_settings`, then run the full suite:

```powershell
$env:DIGITAL_LEAP_TEST_DATABASE_HOST = "127.0.0.1"
$env:DIGITAL_LEAP_TEST_DATABASE_PORT = "5432"
$env:DIGITAL_LEAP_TEST_DATABASE_NAME = "digital_leap_test"
python manage.py test apps.accounts.test_postgres_api apps.accounts.test_api apps.applications.test_workflows apps.accounts.tests --settings=leap_backend.test_settings
```

The test settings reject Supabase and all non-loopback hosts. The tests create
and drop the unmanaged domain tables only in Django's isolated
`test_digital_leap_test` database, which the runner destroys afterwards. The
suite currently passes 18/18. See
[`../docs/backend-validation-status.md`](../docs/backend-validation-status.md)
for the validation record.

## Authorized deployment (Supabase)

Selecting `leap_backend.supabase_settings` is the explicit opt-in for a remote
database and must only be done in an authorized deployment environment, never
for local development or testing.

The backend accepts either `DATABASE_URL` or the separate `DB_*` variables:

- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`
- `DB_HOST`
- `DB_PORT`
- `DB_SSLMODE`
- `DB_CONN_MAX_AGE`
- `DB_CONNECT_TIMEOUT`

Use the Supabase Dashboard Database settings to obtain the host, role, database
name, port, and password. Session Pooler generally uses port `5432`; Transaction
Pooler generally uses port `6543`. Use `sslmode=require`. Never commit actual
credentials.

Copy the placeholders into `backend/.env`, populate them manually, and then
select the Supabase settings module:

```powershell
$env:DJANGO_SETTINGS_MODULE = "leap_backend.supabase_settings"
$env:DJANGO_DEBUG = "false"
$env:DJANGO_SECRET_KEY = "<from your secret manager>"
$env:DJANGO_ALLOWED_HOSTS = "<your production hosts>"
python manage.py check
```

Because `wsgi.py`/`asgi.py` now default to `leap_backend.settings`, a
WSGI/ASGI deployment must set `DJANGO_SETTINGS_MODULE=leap_backend.supabase_settings`
in its process environment explicitly. Even with those settings, do not connect
to Supabase unless that access has been explicitly approved, and never run
migrations or the test suite against it.

API root: `http://localhost:8000/api/v1/`

Swagger: `http://localhost:8000/api/v1/docs/`

OpenAPI schema: `http://localhost:8000/api/v1/schema/`

## Frontend

```powershell
cd ../frontend
npm.cmd install
npm.cmd run dev
```

The frontend HTTP environment is configured in `.env.local` to use
`http://localhost:8000/api/v1`.
