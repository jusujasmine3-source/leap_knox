# PHASE 0 — Architecture Report & Inspection Findings

## Project Structure

| Layer | Technology | Location |
|-------|-----------|----------|
| Frontend | Next.js 16.5.0, React 19.3.1, TypeScript, Tailwind 4 | `frontend/` |
| Backend | Django 5.2, DRF, simplejwt, cors-headers | `backend/` |
| Database | PostgreSQL (external/Supabase-compatible) | External |
| API Contract | CamelCase JSON, `/api/v1/`, HttpOnly JWT cookies | Both |

## Authentication Architecture

**Backend**: Cookie-based JWT. `leap_access` (HttpOnly) and `leap_refresh` (HttpOnly) cookies. CSRF enforced on login/refresh/write operations. `CookieJWTAuthentication` extracts token from cookie. Token versioning via `updated_at` invalidates tokens on password change/logout.

**Frontend (mock mode)**: Opaque token in `sessionStorage` (`leap.demo.token`). `AuthContext.tsx` manages session.

**Frontend (http mode, not yet implemented)**: Should rely on HttpOnly cookies; `client.ts` `request()` uses `credentials: "include"`.

## Five Roles

| Role | Backend DB Constraint | Frontend Support |
|------|----------------------|------------------|
| Student | ✅ | ✅ |
| Coordinator | ✅ | ✅ |
| Supervisor | ✅ | ✅ |
| Organization | ❌ missing | ✅ |
| Administrator | ❌ missing | ✅ |

## Integration Gaps — Status After Changes

| Gap | Status | Resolution |
|-----|--------|------------|
| Frontend `httpApi` unimplemented | ✅ RESOLVED | `httpApi` was already implemented with real `fetch` calls (documentation was outdated) |
| Auth stores tokens in `sessionStorage` | ⚠️ PARTIAL | sessionStorage only used in mock mode; http mode relies on HttpOnly cookies via `credentials: "include"` |
| `adaptUser()` rejects `organization`/`admin` | ✅ RESOLVED | Updated `adaptUser()` to accept all 5 roles including organization and admin |
| Role mismatch (backend constraint) | ⚠️ BLOCKED | Added org/admin to `ROLE_CHOICES` in Django model, but DB check constraint still requires DBA approval to widen |
| Student department modification vulnerability | ✅ RESOLVED | Removed `department` from `StudentProfileUpdateSerializer` and `partial_update()` profile fields |
| Multiple `api.*` methods `unsupported()` | ⚠️ BLOCKED | Requires backend endpoints for organization mgmt, department/programme catalogs, opportunity writes (schema/DBA dependent) |
| No frontend attendance-recording page | ✅ RESOLVED | Created supervisor attendance page (`/supervisor/attendance`) and student attendance page (`/student/attendance`) |
| Email activation unavailable | ⚠️ BLOCKED | `/auth/activate/` returns 503 — schema has no email-verification state; requires DBA approval |

## Changes Made

### Files Modified
1. `backend/apps/accounts/views.py` — Removed `department` from `StudentProfileUpdateSerializer` and `partial_update()` profile fields (security fix: students can no longer modify their authorization-relevant department)
2. `backend/apps/accounts/models.py` — Added `organization` and `admin` to `User.ROLE_CHOICES`
3. `frontend/src/lib/api/client.ts` — Fixed `adaptUser()` to accept all 5 roles (student, coordinator, supervisor, organization, admin)
4. `frontend/src/lib/nav.ts` — Added Attendance nav item to student and supervisor portals

### Files Created
5. `frontend/src/app/supervisor/attendance/page.tsx` — New: supervisor attendance recording page with form and data table
6. `frontend/src/app/student/attendance/page.tsx` — New: student attendance viewing page with data table
7. `PHASE_0_ARCHITECTURE_REPORT.md` — Architecture report (this file)

### Test Results
- Frontend: 65/65 tests pass, TypeScript (`tsc --noEmit`) passes, ESLint passes
- Backend: Cannot run (requires PostgreSQL; tests blocked by missing local PostgreSQL binaries)

### No Files Deleted
All existing project files have been preserved. No deletions were performed.
