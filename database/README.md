# Database Documentation

The project currently has no existing PostgreSQL export or SQL schema in the workspace.

The Django models are the source of truth for the new schema. Migration files are maintained inside each Django application under `backend/apps/*/migrations/`.

Configure PostgreSQL with environment variables documented in `backend/.env.example`. Never commit database credentials or live database files.

## Main relationships

- User -> Student/Coordinator/Supervisor profile: one-to-one
- Department -> Programme: one-to-many
- Organization -> Opportunity: one-to-many
- Student -> Application -> Opportunity
- Application -> Placement: one-to-one
- Placement -> SupervisionVisit: one-to-many
- Placement -> Report: one-to-many
- Placement -> Assessment: one-to-one
- User -> Notification: one-to-many

## Supabase PostgreSQL

Set `DATABASE_URL` to the Supabase PostgreSQL connection string and set `DB_SSLMODE=require`.

Example environment variables:

```text
DATABASE_URL=postgresql://postgres.PROJECT:PASSWORD@HOST:5432/postgres
DB_SSLMODE=require
DB_CONN_MAX_AGE=60
```

No Supabase credentials or live database are included in this repository. Do not run migrations against a live Supabase database until credentials are explicitly supplied and the migration plan is reviewed.

SQLite is only an explicit local fallback. Set `DJANGO_ALLOW_SQLITE_FALLBACK=true` with `DEBUG=true`; absence of database configuration otherwise raises `ImproperlyConfigured` at startup.
