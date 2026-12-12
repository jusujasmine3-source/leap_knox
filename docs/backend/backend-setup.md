# Backend Setup

## Local PostgreSQL

1. Copy `backend/.env.example` to `backend/.env`.
2. Generate `DJANGO_SECRET_KEY`.
3. Set a loopback `DATABASE_URL` or direct `DB_*` values.
4. Set `DB_SSLMODE=disable` for a plain local PostgreSQL server.
5. Run `python manage.py check`.
6. Run `python manage.py runserver 127.0.0.1:8000`.

## Supabase

1. Populate `backend/.env` manually with approved database values.
2. Set `DJANGO_SETTINGS_MODULE=leap_backend.supabase_settings`.
3. Set production secret/host/CORS/CSRF values.
4. Run `python manage.py check`.
5. Run an explicit connection check.
6. Run protected-schema reconciliation only against an approved isolated database.

Do not run migrations or tests against Supabase until authorization and schema reconciliation are complete.
