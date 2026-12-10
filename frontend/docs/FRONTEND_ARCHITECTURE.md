# Frontend Architecture — Digital LEAP Internship Management System

## Overview

Digital LEAP is a role-based Internship Management System frontend built with Next.js 16 (App Router, Turbopack), React 19, TypeScript, and Tailwind CSS v4. It serves five portals: Student, LEAP Coordinator, Academic Supervisor, Host Organization, and University Administrator.

The backend and Supabase database are maintained separately. This frontend is ready to connect to a Django REST backend via a single API seam.

---

## 1. Directory Structure

```
frontend/
├── next.config.ts            # Next.js config (Turbopack CSS rules)
├── tsconfig.json             # Strict TypeScript, path alias @/* -> ./src/*
├── eslint.config.mjs         # ESLint (eslint-config-next)
├── vitest.config.ts          # Vitest config
├── .env.example              # Environment variable template (gitignored)
├── package.json              # Scripts and dependencies
├── scripts/
│   └── dev.js                # npm run dev wrapper: auto-opens browser at actual URL
├── src/
│   ├── app/                  # App Router: route segments = pages
│   │   ├── layout.tsx        # Root layout (providers, Geist fonts, metadata)
│   │   ├── globals.css       # Tailwind v4 design system (academic blue theme)
│   │   ├── page.tsx          # Home: redirects to portal or /login
│   │   ├── (auth)/           # login, register, recover, activate
│   │   ├── student/          # Student portal
│   │   ├── coordinator/      # LEAP Coordinator portal
│   │   ├── supervisor/       # Academic Supervisor portal
│   │   ├── organization/     # Host Organization portal
│   │   └── admin/            # University Administrator portal
│   ├── components/
│   │   ├── auth/RouteGuard.tsx        # Client role-based route protection (UX only)
│   │   ├── layout/PortalFrame.tsx     # RouteGuard + PortalShell
│   │   ├── layout/PortalShell.tsx     # Sidebar, header, notifications, profile menu
│   │   ├── providers/                 # QueryClient, AuthProvider, ToastProvider
│   │   └── ui/                        # Shared presentational UI components
│   └── lib/
│       ├── api/client.ts      # API boundary: mock vs http mode switch
│       ├── api/mockDb.ts      # In-memory dev adapter (ALL API operations)
│       ├── api/seed.ts        # Demo fixture data + credentials
│       ├── auth/AuthContext.tsx # Session context + portalPath(role)
│       ├── config/policies.ts   # Placeholder university policy (unconfirmed)
│       ├── nav.ts             # Role-based navigation items
│       ├── types/models.ts    # Canonical domain types
│       ├── utils/format.ts    # Date/format helpers
│       └── validation/schemas.ts # Zod validation schemas
```

## 2. Layering and Separation of Concerns

| Layer | Responsibility | Location |
|-------|---------------|----------|
| UI components | Presentational, reusable, no portal logic | `src/components/ui/` |
| Layout & shells | Portal shell, sidebar, header, guards | `src/components/layout/`, `src/components/auth/` |
| Providers | Query client, auth session, toasts | `src/components/providers/` |
| Pages | Route segments, client components | `src/app/*/` |
| Data access | API calls through a single boundary | `src/lib/api/client.ts` |
| Mock adapter | In-memory dev store + simulated latency | `src/lib/api/mockDb.ts` |
| Domain types | Canonical frontend↔backend contract | `src/lib/types/models.ts` |
| Validation | Zod schemas | `src/lib/validation/schemas.ts` |
| Auth | Session context, role→path mapping | `src/lib/auth/AuthContext.tsx` |
| Config | Placeholder university policies | `src/lib/config/policies.ts` |

**Rule:** Pages and components import from `@/lib/api/client`, never from `mockDb` directly. This makes swapping to a real HTTP backend a single-file change.

## 3. API Boundary (`client.ts`)

`client.ts` reads `NEXT_PUBLIC_API_MODE`:
- `"mock"` (default): uses `mockDb` — fully functional in-memory adapter with 220ms simulated latency.
- `"http"`: uses `httpApi` — currently a `Proxy` that throws `ApiError(501, "HTTP API mode is not implemented yet")`. The backend developer implements real `fetch` calls here with `credentials: "include"`.

The exported `api` surface is identical in both modes, so **no UI changes are required** when switching to the real backend.

## 4. Authentication Architecture

- `AuthContext.tsx` provides `useAuth()` and `AuthProvider`.
- Demo token is stored in `sessionStorage` (key: `leap.demo.token`) to survive reloads.
- On load, `refresh()` resolves the current user via `api.auth.currentUser(token)`.
- Production design: httpOnly, Secure, SameSite cookie holding the JWT — token never in JS-readable storage.
- `portalPath(role)` maps each role to its portal base path (`/student`, `/coordinator`, `/supervisor`, `/organization`, `/admin`).
- `RouteGuard.tsx` performs client-side redirection (unauthenticated → `/login`; wrong role → own portal). **This is UX only; server-side authorisation is the backend's responsibility.**

## 5. Data Fetching

- TanStack Query (`@tanstack/react-query`) with 30s stale time, `refetchOnWindowFocus: false`.
- Every portal page uses `useQuery` with a role-scoped query key and `enabled: !!user` guard.
- Loading, empty, and error states are handled consistently via `Spinner`, `EmptyState`, `ErrorState`.

## 6. Forms and Validation

- `react-hook-form` + `zodResolver` with schemas in `src/lib/validation/schemas.ts`.
- Schemas: `loginSchema`, `registerSchema`, `recoverSchema`, `activateSchema`, `profileSchema`, `opportunitySchema`, `applicationSchema`, `reportSchema`, `visitSchema`.
- Shared `FormField`, `Input`, `Textarea`, `Select` UI components render labels, errors, and hints accessibly.


## 7. UI Design System

- Tailwind v4 with CSS variables in `globals.css` (academic blue brand, semantic success/warning/danger/info tones, defined border-radius and shadows).
- Shared components: `Button`, `Input`, `Textarea`, `Select`, `FormField`, `Card`, `Badge`/`StatusBadge`, `StatCard`, `DataTable`, `Dialog`, `ConfirmDialog`, `SearchInput`, `Pagination`, `PageHeader`, `Avatar`, `EmptyState`, `ErrorState`, `Skeleton`, `TableSkeleton`, `Spinner`, `Feedback` (toast).
- `PolicyNote` renders a visible "Policy pending confirmation" marker wherever unconfirmed policy values are used.

## 8. Route Protection and Roles

Five roles (`student`, `coordinator`, `supervisor`, `organization`, `admin`) each have a dedicated portal under `src/app/<role>/`. `NAV_BY_ROLE` in `src/lib/nav.ts` defines the sidebar navigation per role. `PortalFrame(role)` wraps `RouteGuard` + `PortalShell` so every portal route is role-guarded.

## 9. Testing

- Vitest with jsdom. Test files live alongside source (`*.test.ts` / `*.test.tsx`).
- 60 tests across 10 files covering auth, placements, reports, opportunities, applications, analytics, admin, schemas, and DataTable.
- Run with `npm run test`.

## 10. Portability

- No machine-specific absolute paths in source code. `scripts/dev.js` resolves paths via `fileURLToPath(import.meta.url)`.
- `.gitignore` excludes `node_modules/`, `.next/`, `coverage/`, `.env*`, `*.tsbuildinfo`, `out/`, `build/`.
- `npm run dev` automatically opens the default browser at the actual Next.js URL (handles alternate ports when 3000 is occupied).

