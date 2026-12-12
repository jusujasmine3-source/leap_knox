# DIGITAL LEAP Internship Management System

DIGITAL LEAP is a role-based internship management system for students, coordinators, academic supervisors, host organizations, and university administrators.

## Structure

- `frontend/` - Next.js 16, React 19, and TypeScript application.
- `backend/` - Django REST Framework API and modular Django applications.
- `database/` - Database design documentation and non-secret schema resources.
- `docs/` - Architecture, API, testing, requirements, and deployment documentation.

## Run the frontend

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

The frontend runs at `http://localhost:3000`.

## Run the backend

The existing Supabase domain schema is protected. Do not run migrations against
Supabase or another shared database. Local development uses the default
`leap_backend.settings`, which refuses any non-loopback database host unless a
remote database has been explicitly selected, so local commands cannot
silently connect to Supabase:

```powershell
cd backend
Copy-Item .env.example .env
# Generate a key with: python -c "import secrets; print(secrets.token_urlsafe(50))"
# Then set DJANGO_DEBUG=true, DJANGO_SECRET_KEY, DJANGO_ALLOWED_HOSTS and a
# loopback-only DATABASE_URL (postgresql://postgres:<password>@127.0.0.1:5432/digital_leap_dev)
# in .env. Never commit .env.
python -m pip install -r requirements.txt
python manage.py check
python manage.py runserver 127.0.0.1:8000
```

Running the API requires an explicitly configured PostgreSQL database whose
schema has been approved and verified. Do not point it at Supabase for local
development or testing. `leap_backend.supabase_settings` is for explicitly
authorized deployments only (select it deliberately with
`DJANGO_SETTINGS_MODULE=leap_backend.supabase_settings`). The API runs at
`http://localhost:8000/api/v1/`, Swagger at `/api/v1/docs/`, and the OpenAPI
schema at `/api/v1/schema/`.

Environment configuration is documented in `frontend/.env.example` and `backend/.env.example`.
Populate Supabase credentials only in `backend/.env`; never commit them or place
them in frontend variables. Use the Session Pooler or Transaction Pooler details
from Supabase Project Settings, and follow
[`docs/database/supabase-connection-guide.md`](./docs/database/supabase-connection-guide.md).
PostgreSQL test setup and current validation results are in
[`docs/backend-validation-status.md`](./docs/backend-validation-status.md).

## Version control and CI

This project is a local Git repository on branch `main`. GitHub Actions
(`.github/workflows/ci.yml`) runs the backend PostgreSQL suite and the
frontend lint/typecheck/test/build/audit checks on pushes and pull requests
to `main`. No remote is configured by default; `.env` files and other secrets
are gitignored and must never be committed.

To connect the repository to GitHub later (requires authorization and the
GitHub CLI or a browser-created repository):

```powershell
# Option A: create the remote repo with the GitHub CLI and push main
gh repo create digital-leap-management --private --source=. --remote=origin --push

# Option B: create an empty private repository on GitHub, then:
git remote add origin https://github.com/<owner>/<repo>.git
git push -u origin main
```
# leap_knox
