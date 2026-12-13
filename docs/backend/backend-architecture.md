# Backend Architecture

- Django 5.2 application with modular apps.
- Django REST Framework API under `/api/v1/`.
- Custom `accounts.User` model backed by the external `users` table.
- Cookie JWT authentication with 30-minute access and 7-day rotating refresh tokens.
- External domain tables are modeled as `managed = False`.
- Migration modules isolate Supabase-compatible account mapping and disable legacy per-app migrations.
- Global IsAuthenticated permissions, scoped querysets, and action-level role validation.
