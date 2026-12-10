# System Architecture

Digital LEAP is separated into an independently runnable Next.js frontend and Django REST Framework backend.

## Frontend

The frontend uses Next.js App Router, React Query, React Hook Form, Zod, and a centralized API client in `frontend/src/lib/api/client.ts`.

## Backend

The backend is a Django project in `backend/leap_backend/` with modular applications under `backend/apps/`:

- `accounts`
- `academics`
- `organizations`
- `opportunities`
- `applications`
- `placements`
- `supervision`
- `reports`
- `notifications`
- `administration`
- `analytics`

## Authentication

JWT access and refresh tokens protect API operations. Role and object ownership checks are enforced by Django permissions and view logic.
