# Supabase Connection Guide

## Required Manual Configuration

Open `backend/.env`. This file is local and gitignored. Populate only placeholder values from the approved Supabase project.

For direct configuration, set:

- `DB_NAME`: PostgreSQL database name, normally `postgres`.
- `DB_USER`: PostgreSQL database role.
- `DB_PASSWORD`: database role password.
- `DB_HOST`: Supabase pooler or direct database host.
- `DB_PORT`: `5432` for Session Pooler or `6543` for Transaction Pooler.
- `DB_SSLMODE`: `require`.
- `DB_CONN_MAX_AGE`: persistent connection seconds, for example `60`.
- `DB_CONNECT_TIMEOUT`: connection timeout seconds, for example `10`.

Alternative: set `DATABASE_URL` to the approved PostgreSQL connection string. Do not place the string in source or documentation.

## Obtain Connection Details

In Supabase Dashboard:

1. Open the approved project.
2. Open Project Settings.
3. Open Database.
4. Select the PostgreSQL connection string and pooler mode.
5. Use Session Pooler for persistent Django connections or Transaction Pooler for serverless/short-lived deployments.
6. Confirm the password belongs to the approved database role.

## Start Locally for Supabase

```powershell
cd backend
Copy-Item .env.example .env
# Populate .env manually
$env:DJANGO_SETTINGS_MODULE="leap_backend.supabase_settings"
$env:DJANGO_DEBUG="false"
python manage.py check
python manage.py shell -c "from django.db import connection; connection.ensure_connection(); print(connection.vendor)"
```

Do not run migrations or test suites until schema ownership and live compatibility are approved.

## Security Rules

- Never commit `.env`.
- Never place credentials in frontend variables.
- Never paste credentials into chats, logs, screenshots, or documentation.
- Use the secret manager for deployed environments.
