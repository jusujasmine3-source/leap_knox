# Digital LEAP — Internship Management System (Frontend)

**Digital LEAP** is a role-based Internship Management System built for Limkokwing University of Creative Technology, Sierra Leone. It connects students, LEAP coordinators, academic supervisors, host organizations, and university administrators in a single platform for managing internship applications, placements, supervision visits, assessments, and reports.

This repository contains the **frontend only** (Next.js App Router, React, TypeScript, Tailwind CSS). The backend and Supabase database are maintained separately by the backend developer.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Modules](#2-system-modules)
3. [Technology Stack](#3-technology-stack)
4. [Project Architecture](#4-project-architecture)
5. [Installation Requirements](#5-installation-requirements)
6. [Installation Instructions](#6-installation-instructions)
7. [Running the Application](#7-running-the-application)
8. [Demo Authentication](#8-demo-authentication)

---

## 1. Project Overview

**Purpose.** Digital LEAP digitises the end-to-end internship lifecycle at Limkokwing University: students discover and apply to internship opportunities, coordinators approve applications and manage placements, academic supervisors record visits and assess performance, host organisations post opportunities and review applicants, and administrators oversee users, departments, programmes, and organisations.

**Problem it addresses.** Previously, internship administration was fragmented across email, spreadsheets, and paper forms. Digital LEAP centralises applications, placements, supervision records, assessments, and reports with role-based access so every stakeholder works from a single source of truth.

**Main objectives.**
- Role-based portals for five user types (Student, LEAP Coordinator, Academic Supervisor, Host Organization, University Administrator).
- Internship opportunity discovery, application, and tracking.
- Placement management with supervisor assignment and student confirmation.
- Supervision visit recording and progress monitoring.
- Internship report submission and supervisor review.
- Assessment of student performance using configurable university policy criteria.
- Notifications and status badges throughout the journey.

**Intended users.**
- **Students** — apply to internships, track applications, submit reports, view assessments.
- **LEAP Coordinators** — manage students, applications, placements, organisations.
- **Academic Supervisors** — supervise assigned students, record visits, review reports, assess performance.
- **Host Organizations** — post opportunities, review applications, manage assigned interns.
- **University Administrators** — manage users, roles, departments, programmes, organisations, system settings.


---

## 2. System Modules

The application is organised into five role-based portals plus public authentication pages.

### Student Portal
- **Dashboard** — applications, active placements, reports submitted, and completed assessments stats plus recent activity.
- **Internship Opportunities** — browse, search, and filter published opportunities; apply with a cover letter.
- **Opportunity Details** — view full opportunity details and apply (when open and positions remain).
- **My Applications** — track application status; withdraw pending applications.
- **My Placements** — view placement details, supervisor, and dates.
- **Supervision Records** — view supervision visits, dates, mode, and ratings.
- **Reports** — submit internship reports; view feedback.
- **Assessments** — view completed assessment results and overall scores.
- **My Profile** — edit personal information (first name, last name, phone, level).

### LEAP Coordinator Portal
- **Dashboard** — total students, pending applications, active placements, reports to review.
- **Student Management** — view and manage all registered students.
- **Application Management** — review and approve/reject all student applications.
- **Opportunity Management** — publish/close internship opportunities.
- **Placement Management** — view and manage all placements.
- **Organizations** — view host organisations.
- **Supervision** — view all supervision visits.
- **Reports** — view all submitted reports.

### Academic Supervisor Portal
- **Dashboard** — assigned students, reports to review, visits recorded, assessments done.
- **My Students** — view assigned students and placement details.
- **Visits** — record supervision visits (form placeholder in this iteration).
- **Reports** — review and provide feedback on submitted reports.
- **Assessments** — assess student performance using policy criteria.

### Host Organization Portal
- **Dashboard** — published opportunities, applications, active interns, pending review.
- **Organization Profile** — manage organisation details and contacts.
- **Internship Opportunities** — create, publish, close opportunities.
- **Applications** — review applications to the organisation's opportunities.
- **Interns** — view assigned interns and their placement details.

### University Administrator Portal
- **Dashboard** — total users, active accounts, departments, organisations.
- **User Management** — activate/deactivate user accounts.
- **Roles & Permissions** — view role definitions and capability notes.
- **Departments** — manage academic departments.
- **Programmes** — manage academic programmes.
- **Organizations** — manage host organisations.
- **Settings** — configure placeholder university policies (application deadline, minimum internship weeks, assessment criteria, grading scale).
- **Activity** — view recent user activity.

### Public Pages
- **Login** — sign in with demo credentials; link to registration and password recovery.
- **Register** — create a new student account.
- **Recover** — request a password reset link (demo: always succeeds, no email sent).
- **Activate** — activate an account with a token and set a password (demo: always succeeds).


---

## 3. Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router, Turbopack) | 16.5.0 |
| UI Library | React | 19.3.1 |
| React DOM | react-dom | 19.3.1 |
| Language | TypeScript | ^5 |
| Styling | Tailwind CSS | 4.3.3 |
| Tailwind Turbopack | @tailwindcss/turbopack | 4.3.3 |
| Forms | react-hook-form | ^7.92.0 |
| Form Validation | zod | ^4.6.7 |
| Zod Resolvers | @hookform/resolvers | ^7.0.12 |
| Data Fetching | @tanstack/react-query | ^5.108.5 |
| Icons | lucide-react | ^1.88.0 |
| Linting | ESLint (eslint-config-next) | ^10 / 16.5.0 |
| Testing | Vitest + @testing-library | ^5.1.2 / ^16.x |
| Fonts | next/font (Geist) | built-in |

**Package manager:** npm (see `package.json` scripts).
**Recommended editor:** Visual Studio Code.

---

## 4. Project Architecture

```
frontend/
├── next.config.ts            # Next.js config (Turbopack CSS rules)
├── tsconfig.json             # TypeScript config (strict mode, path alias @/*)
├── eslint.config.mjs         # ESLint config (eslint-config-next)
├── vitest.config.ts          # Vitest config
├── .env.example              # Environment variable template
├── package.json              # Scripts and dependencies
├── scripts/
│   └── dev.js                # `npm run dev` wrapper: auto-opens browser at actual URL
├── src/
│   ├── app/                  # Next.js App Router (route segments = pages)
│   │   ├── layout.tsx        # Root layout (providers, fonts, metadata)
│   │   ├── globals.css       # Tailwind v4 design system (academic blue theme)
│   │   ├── page.tsx          # Home (redirects to portal or /login)
│   │   ├── (auth)/           # Auth routes: login, register, recover, activate
│   │   ├── student/          # Student portal pages
│   │   ├── coordinator/      # LEAP Coordinator portal pages
│   │   ├── supervisor/       # Academic Supervisor portal pages
│   │   ├── organization/     # Host Organization portal pages
│   │   └── admin/            # University Administrator portal pages
│   ├── components/
│   │   ├── auth/RouteGuard.tsx        # Client-side role-based route protection (UX only)
│   │   ├── layout/PortalFrame.tsx     # RouteGuard + PortalShell wrapper
│   │   ├── layout/PortalShell.tsx     # Sidebar, header, notifications, profile menu
│   │   ├── providers/                 # QueryClient, AuthProvider, ToastProvider
│   │   └── ui/                        # Shared UI: Button, Input, Card, Badge, Dialog,
│   │                                   DataTable, Pagination, SearchInput, StatCard,
│   │                                   EmptyState, ErrorState, Spinner, ConfirmDialog,
│   │                                   PageHeader, Avatar, PolicyNote, Feedback
│   └── lib/
│       ├── api/
│       │   ├── client.ts      # API boundary: mock vs http mode switch
│       │   ├── mockDb.ts      # In-memory dev adapter (ALL API operations)
│       │   └── seed.ts        # Demo fixture data + credentials
│       ├── auth/AuthContext.tsx # Session context + portalPath(role) mapper
│       ├── config/policies.ts   # Placeholder university policy (unconfirmed)
│       ├── nav.ts             # Role-based navigation items (NAV_BY_ROLE)
│       ├── types/models.ts    # Canonical domain types (Role, User, Student, ...)
│       ├── utils/format.ts    # formatDate, formatDateTime, relativeTime, initials, humanize
│       └── validation/schemas.ts # Zod schemas: login, register, recover, activate, etc.
```

### Key architectural decisions
- **API boundary (`client.ts`)**: The UI imports from `@/lib/api/client`, never from `mockDb` directly. `client.ts` selects mock or HTTP mode via `NEXT_PUBLIC_API_MODE`. When the Django backend is ready, set `NEXT_PUBLIC_API_MODE=http` and implement the HTTP branch — no UI changes required because the exported `api` surface is identical.
- **Mock adapter (`mockDb.ts`)**: An isolated in-memory store with simulated network latency (220ms) so loading/empty/error states are real. Nothing is persistent — a page refresh resets all mutations.
- **Domain types (`models.ts`)**: The canonical contract between frontend and future backend. Shared by mock adapter and UI.
- **Authentication (`AuthContext.tsx`)**: Demo token held in `sessionStorage` to survive reloads. Production design uses httpOnly, Secure, SameSite cookies. Role-based redirection via `portalPath(role)`.
- **Route protection (`RouteGuard.tsx`)**: Client-side UX guard only. Redirects unauthenticated users to `/login` and wrong-role users to their own portal. **Server-side authorisation is the backend's responsibility.**
- **Data fetching**: TanStack Query with 30s stale time, used consistently across portals.
- **Forms**: react-hook-form + zod resolvers for client-side validation with accessible error messages.


---

## 5. Installation Requirements

- **Operating system:** Windows 10/11 (developed and tested on Windows 11).
- **Node.js:** LTS (v20+) — required by Next.js 16 and TypeScript ^5.
- **npm:** bundled with Node.js.
- **Editor:** Visual Studio Code recommended.
- **Browser:** Any modern default browser (Edge, Chrome, Firefox).

---

## 6. Installation Instructions

Open a terminal (PowerShell or Command Prompt) and run:

```bash
cd "C:\Users\1\Desktop\Digital LEAP Internship Management System\frontend"
npm install
```

This installs all dependencies listed in `package.json`. No backend or database is required to run the frontend in demo mode.

---

## 7. Running the Application

```bash
npm run dev
```

**What happens:**
1. Next.js development server starts (Turbopack).
2. The actual development URL is detected automatically (including if Next.js falls back to an alternate port because 3000 is occupied).
3. Your default web browser opens automatically to that URL.
4. The Digital LEAP application loads.
5. The VS Code terminal continues running the development server.
6. Hot Module Replacement (HMR) continues working — code changes reflect in the browser automatically.

If browser launching does not work, open the URL shown in the terminal manually (default: `http://localhost:3000`, or the alternate port Next.js reports).

---

## 8. Demo Authentication

The mock authentication system uses an in-memory store with demo credentials. Passwords are fictional and for demonstration only.

| Role | Email | Password |
|------|-------|----------|
| Student | aminata.koroma@limkokwing.edu.sl | demo1234 |
| Student | ibrahim.bangura@limkokwing.edu.sl | demo1234 |
| Student | fatmata.sesay@limkokwing.edu.sl | demo1234 |
| Student | mohamed.turay@limkokwing.edu.sl | demo1234 |
| LEAP Coordinator | samuel.conteh@limkokwing.edu.sl | demo1234 |
| Academic Supervisor | isatu.kargbo@limkokwing.edu.sl | demo1234 |
| Academic Supervisor | abdul.carew@limkokwing.edu.sl | demo1234 |
| Host Organization | mariama@freetowntech.sl | demo1234 |
| University Administrator | kadi.lansana@limkokwing.edu.sl | demo1234 |

**How mock authentication works:**
- On login, the mock adapter validates email/password against the seed credentials and issues an opaque token stored in `sessionStorage` (key: `leap.demo.token`).
- On page reload, `AuthProvider` resolves the current user from the token via `api.auth.currentUser(token)`.
- Demo tokens expire after 8 hours (simulated).
- Logout clears `sessionStorage` and calls `api.auth.logout`.

> ⚠️ These are **demo-only** credentials. The backend developer must implement real authentication (httpOnly JWT cookies, password hashing, etc.) independent of this frontend demo.


---

## 9. Application Routes

### Public
| Route | Purpose |
|-------|---------|
| `/` | Home — redirects to user's portal or `/login` |
| `/login` | Sign in |
| `/register` | Student registration |
| `/recover` | Forgot password |
| `/activate` | Account activation |

### Student Portal (`/student/*`)
| Route | Purpose |
|-------|---------|
| `/student` | Dashboard |
| `/student/opportunities` | Browse opportunities |
| `/student/opportunities/[id]` | Opportunity details |
| `/student/opportunities/[id]/apply` | Apply to opportunity |
| `/student/applications` | My applications |
| `/student/placements` | My placements |
| `/student/supervision` | Supervision records |
| `/student/reports` | Submit/view reports |
| `/student/assessments` | My assessments |
| `/student/profile` | My profile |

### LEAP Coordinator Portal (`/coordinator/*`)
| Route | Purpose |
|-------|---------|
| `/coordinator` | Dashboard |
| `/coordinator/students` | Student management |
| `/coordinator/applications` | Application management |
| `/coordinator/opportunities` | Opportunity management |
| `/coordinator/placements` | Placement management |
| `/coordinator/organizations` | Organization management |
| `/coordinator/supervision` | Supervision management |
| `/coordinator/reports` | Report management |

### Academic Supervisor Portal (`/supervisor/*`)
| Route | Purpose |
|-------|---------|
| `/supervisor` | Dashboard |
| `/supervisor/students` | My assigned students |
| `/supervisor/students/[id]` | Student details |
| `/supervisor/visits` | Record/view visits |
| `/supervisor/reports` | Report reviews |
| `/supervisor/assessments` | Student assessments |

### Host Organization Portal (`/organization/*`)
| Route | Purpose |
|-------|---------|
| `/organization` | Dashboard |
| `/organization/profile` | Organization profile |
| `/organization/opportunities` | Manage opportunities |
| `/organization/applications` | Application reviews |
| `/organization/interns` | Assigned interns |
| `/organization/interns/[id]` | Intern details |

### University Administrator Portal (`/admin/*`)
| Route | Purpose |
|-------|---------|
| `/admin` | System dashboard |
| `/admin/users` | User management |
| `/admin/roles` | Roles & permissions |
| `/admin/departments` | Department management |
| `/admin/programmes` | Programme management |
| `/admin/organizations` | Organization management |
| `/admin/settings` | System settings / policies |
| `/admin/activity` | Activity & audit log |

---

## 10. Frontend API Architecture

The frontend communicates through a single API boundary (`src/lib/api/client.ts`) that wraps an in-memory development adapter (`src/lib/api/mockDb.ts`).

### API surface
| Domain | Service | Operations |
|--------|---------|------------|
| Auth | `api.auth` | login, register, requestPasswordReset, activateAccount, currentUser, logout |
| Reference | `api.reference` | departments, programmes |
| Students | `api.students` | list, get, updateProfile |
| Organizations | `api.organizations` | list, get, update |
| Opportunities | `api.opportunities` | list (with filter), get, create, setStatus |
| Applications | `api.applications` | listForStudent, listAll, listForOrganization, create, withdraw, review |
| Placements | `api.placements` | listForStudent, listForSupervisor, listForOrganization, listAll, assignSupervisor, confirm, decline |
| Visits | `api.visits` | listForSupervisor, listForStudent, listAll, create |
| Reports | `api.reports` | listForStudent, listForSupervisor, listAll, create, review |
| Assessments | `api.assessments` | listForSupervisor, listForStudent, listAll, upsert |
| Notifications | `api.notifications` | listForUser, markRead, markAllRead |
| Analytics | `api.analytics` | dashboard(role, userId) |
| Admin | `api.admin` | listUsers, setUserActive, departments, programmes |

### Error handling
All operations throw `ApiError` (with `status` and `message`) on failure. UI components catch these and display toasts/inline error messages.

### Data shapes
Defined in `src/lib/types/models.ts` (Role, User, Student, Coordinator, Supervisor, Organization, Admin, Department, Programme, OrganizationProfile, Opportunity, Application, Placement, SupervisionVisit, InternshipReport, Assessment, AppNotification, StatCardData, ActivityItem, LoginRequest, RegisterRequest, AuthSession).


---

## 11. Backend Integration Guide

The backend developer (your friend) owns the Django REST backend and Supabase database independently. This frontend is ready to connect to it.

### How to integrate
1. **Review `src/lib/api/client.ts`** — this is the integration seam. The exported `api` object has the same shape in mock and HTTP mode.
2. **Review `src/lib/api/mockDb.ts`** — every mock operation documents the expected request/response shape and error behaviour. Use these as the contract for your DRF endpoints.
3. **Review `src/lib/types/models.ts`** — these TypeScript interfaces describe the payloads the frontend expects/sends. Align your Django serializers with them.
4. **Implement the HTTP branch in `client.ts`** — replace the `httpApi` Proxy with real `fetch` calls using `credentials: "include"` so httpOnly JWT cookies are sent.
5. **Set `NEXT_PUBLIC_API_MODE=http`** in `.env.local` to switch from mock to real backend.
6. **Connect authentication** — replace the demo `sessionStorage` token with an httpOnly cookie-based session; update `AuthContext.tsx` accordingly (the `useAuth` surface stays the same).
7. **Replace mock data progressively** — UI components call `api.*` methods, so once your endpoints are live, data flows automatically. No UI changes required if you preserve the response shapes.
8. **Preserve existing UI components** — do not modify `components/ui`, `components/layout`, or portal pages unless needed for new backend-driven behaviour.

### Important boundary notes
- The mock adapter is **not persistent** — page refresh resets mutations. Your real backend will provide persistence.
- Frontend route protection (`RouteGuard`) is **UX only**. You must independently enforce authentication, permissions, and data access on the server.
- Policy values in `src/lib/config/policies.ts` are unconfirmed placeholders — confirm them with the university before production.
- Do not modify the Supabase database or backend — that is your friend's responsibility.

### Questions for the backend developer (to agree)
- Exact Django REST route prefixes (e.g., `/api/v1/auth/login/`).
- Whether `NEXT_PUBLIC_API_MODE=http` should point to a relative or absolute base URL.
- Cookie names and attributes for the httpOnly JWT session.
- Field mappings between Supabase tables and the frontend TypeScript interfaces.
- Whether assessment weightings and grading scale come from the DB or config.


---

## 12. Environment Variables

Copy `.env.example` to `.env.local` and adjust:

```
# Digital LEAP Internship Management System — Environment Variables
# Copy this file to .env.local and adjust values as needed.

# API mode: "mock" (in-memory adapter, default) or "http" (Django REST backend)
# When set to "http", implement the HTTP branch in src/lib/api/client.ts
NEXT_PUBLIC_API_MODE=mock

# Optional: Show demo credentials on the login page (default: true in development)
# Set to "false" in production to hide demo account information.
NEXT_PUBLIC_SHOW_DEMO_CREDS=true
```

**Notes:**
- `.env*` files are gitignored — never commit real credentials.
- `NEXT_PUBLIC_*` variables are exposed to the browser; do not put secrets in them.
- No backend API URL is required in demo mode.

---

## 13. Testing Commands

| Command | Purpose |
|---------|---------|
| `npx tsc --noEmit` | Type-check the project with strict TypeScript (expect 0 errors) |
| `npm run lint` | Run ESLint (expect 0 errors, 0 warnings) |
| `npm run test` | Run Vitest test suite (expect 60/60 passing) |
| `npm run build` | Production build with Next.js (expect success) |

Run all four before handing off or after integrating the backend.

---

## 14. Development Guidelines

- **Path alias:** `@/*` maps to `./src/*` (configured in `tsconfig.json`).
- **Components:** Keep shared UI in `src/components/ui/` (presentational, no portal logic). Portal shells and guards in `src/components/layout/` and `src/components/auth/`.
- **Pages:** One route segment = one page file under `src/app/`. All pages are client components (`"use client"`) because they depend on auth context.
- **Data access:** Always call `api.*` from `@/lib/api/client`. Never import `mockDb` directly from a page or component.
- **Validation:** Use zod schemas from `@/lib/validation/schemas` with react-hook-form resolvers.
- **Types:** Define/extend domain types in `@/lib/types/models.ts`; do not use `any` where a model exists.
- **Styling:** Tailwind v4 with CSS variables in `globals.css` (academic blue design system). Reuse `Button`, `Input`, `Badge`, `Card`, `StatCard`, `DataTable`, `Dialog`, `ConfirmDialog`, `SearchInput`, `Pagination`.
- **Loading/empty/error:** Use `Spinner`, `EmptyState`, `ErrorState` consistently; `DataTable` handles loading/empty automatically.
- **Notifications:** Use `useToast()` from `@/components/providers/ToastProvider`.
- **Commit discipline:** Do not commit `.env*`, `node_modules/`, `.next/`, `coverage/`, or `*.tsbuildinfo` (see `.gitignore`).

---

## 15. Known Limitations

- **Mock data only:** All data is served by the in-memory adapter; nothing persists across refreshes until the backend is connected.
- **Visit recording form:** The supervisor "Record Visit" dialog shows a placeholder ("Visit recording form coming in next iteration") — the create visit API exists in the mock adapter but the form UI is not yet wired.
- **Opportunity creation:** Coordinators/organizations can publish/close opportunities but there is no create-opportunity form in this iteration (the `opportunitiesApi.create` method exists in the mock adapter).
- **Assessment save:** The supervisor assessment dialog shows a demo toast ("Assessment saved (demo)") — the `assessmentsApi.upsert` method exists in the mock adapter but the dialog does not yet call it.
- **Placement actions:** The student and coordinator placement pages are read-only in this iteration. The mock adapter exposes `placementsApi.confirm`, `placementsApi.decline`, and `placementsApi.assignSupervisor`, but the placement UIs do not yet surface confirm/decline/assign-supervisor controls.
- **Notification read state:** The notification bell lists notifications and links to their target pages, but does not yet call `notificationsApi.markRead`/`markAllRead`; unread indicators persist until the in-memory store resets.
- **Policy placeholders:** Assessment criteria, grading scale, deadlines, and internship duration are unconfirmed placeholders (visible "Policy pending confirmation" markers).
- **Client-side route protection only:** Frontend guards are UX; server-side authorisation must be enforced by the backend.
- **No real email:** Password recovery and account activation are demo-only (no email actually sent).

---

## 16. Backend Developer Handover Notes

### Integration dependencies
- The frontend expects a Django REST backend implementing the operations listed in Section 10.
- Set `NEXT_PUBLIC_API_MODE=http` and implement the HTTP branch in `src/lib/api/client.ts`.
- Use `credentials: "include"` for httpOnly JWT cookie forwarding.
- Preserve response shapes from `mockDb.ts` so UI components work unchanged.

### Separation of concerns
- **Frontend (this repo):** UI, components, mock adapter, TypeScript contracts, validation, routing.
- **Backend (separate):** Django REST API, Supabase database, authentication/authorization, business logic, data persistence.

### Unresolved questions for the backend developer
1. What are the exact Django REST route paths for each frontend API operation?
2. Will the API base URL be relative or absolute? Where should it be configured?
3. What are the cookie name/attributes for the httpOnly JWT session?
4. Do Supabase table column names match the frontend TypeScript interfaces, or is a mapping layer needed?
5. Should policy values (assessment criteria, grading scale) be fetched from the backend or kept as frontend config?

---

## Additional Documentation

- [`docs/FRONTEND_ARCHITECTURE.md`](docs/FRONTEND_ARCHITECTURE.md) — detailed architecture and data flow.
- [`docs/API_INTEGRATION_SPECIFICATION.md`](docs/API_INTEGRATION_SPECIFICATION.md) — every frontend API operation, suggested backend routes, payloads, responses, and error contracts.
- [`docs/BACKEND_HANDOVER.md`](docs/BACKEND_HANDOVER.md) — backend developer integration checklist and open questions.
- [`docs/DEVELOPMENT_GUIDE.md`](docs/DEVELOPMENT_GUIDE.md) — coding conventions, component organisation, and workflow.

---

**Maintained by:** Frontend Development — Digital LEAP Internship Management System  
**University:** Limkokwing University of Creative Technology, Sierra Leone  
**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS · Vitest

