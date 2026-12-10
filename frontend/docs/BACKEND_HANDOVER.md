# Backend Developer Handover — Digital LEAP Frontend

Prepared for the backend developer (Supabase + Django REST). This frontend is complete and ready for backend integration. You own the backend API and database independently; do not modify this frontend's database or connect Supabase from here.

---

## 1. Integration Seam

The single integration point is `frontend/src/lib/api/client.ts`.

- It reads `NEXT_PUBLIC_API_MODE`.
- `"mock"` (current): uses `src/lib/api/mockDb.ts` — a fully functional in-memory adapter with 220ms simulated latency. Nothing persists across refreshes.
- `"http"`: uses a `Proxy` that throws `ApiError(501, "HTTP API mode is not implemented yet")`. You must replace this Proxy with real `fetch` calls.

**Your task:** Implement the HTTP branch in `client.ts` and set `NEXT_PUBLIC_API_MODE=http` in `.env.local`. The exported `api` surface stays identical, so no UI changes are required if you preserve response shapes.

---

## 2. API Contract

Review `docs/API_INTEGRATION_SPECIFICATION.md` for every operation, suggested route, request payload, response shape, auth requirements, role permissions, and error contract.

Key types live in `frontend/src/lib/types/models.ts`:
- `Role`: `student \| coordinator \| supervisor \| organization \| admin`
- `AnyUser`, `Student`, `Coordinator`, `Supervisor`, `Organization`, `Admin`
- `Department`, `Programme`, `OrganizationProfile`
- `Opportunity`, `Application`, `Placement`
- `SupervisionVisit`, `InternshipReport`, `Assessment`
- `AppNotification`, `StatCardData`, `ActivityItem`
- `LoginRequest`, `RegisterRequest`, `AuthSession`

All failures throw `ApiError { status, message }`.

---

## 3. Authentication

Current (demo): opaque token in `sessionStorage` (key `leap.demo.token`), 8-hour simulated expiry. `AuthContext.tsx` resolves the current user via `api.auth.currentUser(token)` on load.

Required (production): httpOnly, Secure, SameSite cookie holding a JWT. Update `AuthContext.tsx` to read the session from the cookie (or a `/auth/me` endpoint) instead of `sessionStorage`. Keep the `useAuth` surface (`user`, `role`, `login`, `register`, `logout`, `refresh`, `initializing`, `portalPath`) so pages don't break.

---

## 4. Authorisation Boundary

Frontend route protection (`RouteGuard`, `PortalFrame`) is **UX only**. It redirects unauthenticated users to `/login` and wrong-role users to their own portal. You must independently enforce authentication, permissions, and data access on the server for every endpoint.

---

## 5. Data Model — Questions for You

Do not infer Supabase table structure from this frontend. Confirm the following:

1. Exact Django REST route prefix (e.g., `/api/v1/`).
2. Absolute or relative API base URL, and where to configure it.
3. Cookie name and attributes for the httpOnly JWT session.
4. Column-name mapping between Supabase tables and frontend TypeScript interfaces.
5. Whether assessment criteria/weightings and grading scale live in the DB or frontend config (currently placeholders in `src/lib/config/policies.ts`).

---

## 6. Progressive Integration Checklist

- [ ] Implement HTTP branch in `src/lib/api/client.ts` (one method at a time).
- [ ] Set `NEXT_PUBLIC_API_MODE=http` in `.env.local`.
- [ ] Connect authentication (httpOnly cookie + `/auth/me`).
- [ ] Verify each `api.*` operation against your endpoints using the mock adapter as the behaviour reference.
- [ ] Confirm response shapes match `src/lib/types/models.ts`.
- [ ] Run `npm run build`, `npm run test`, `npm run lint`, `npx tsc --noEmit` after integration.

---

## 7. What to Preserve

- All UI components under `src/components/ui/` and `src/components/layout/`.
- All portal pages under `src/app/*/`.
- The mock adapter (`mockDb.ts`) — keep it as a fallback for offline/demo work; do not delete.
- Validation schemas (`schemas.ts`) and domain types (`models.ts`).
- `scripts/dev.js` (auto browser launch on `npm run dev`).

---

## 8. Commands to Run

```bash
cd frontend
npm install
npm run dev        # browser opens automatically
npx tsc --noEmit   # type check
npm run lint       # lint
npm run test       # vitest (60/60)
npm run build      # production build
```

---

## 9. Contacts / Ownership

- Frontend (this repo): UI, UX, mock adapter, TypeScript contracts, routing, tests.
- Backend (your repo): Django REST API, Supabase database, auth/authz, business logic, persistence.
