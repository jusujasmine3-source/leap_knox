# Development Guide — Digital LEAP Frontend

Conventions, component organisation, and workflow for contributors to the Digital LEAP Internship Management System frontend.

---

## 1. Getting Started

```bash
cd frontend
npm install
npm run dev          # Next.js starts; default browser opens automatically
```

The dev wrapper (`scripts/dev.js`) detects the actual Next.js URL (including alternate ports when 3000 is occupied) and opens it once. The terminal keeps running the server with HMR.

---

## 2. Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start dev server (auto-opens browser) |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
| `npm run test` | Vitest |
| `npx tsc --noEmit` | Strict type check |

---

## 3. File Conventions

- **Path alias:** `@/*` → `./src/*` (configured in `tsconfig.json`).
- **Pages:** One route segment = one page file under `src/app/<role>/`. All pages are `"use client"`.
- **Components:** Presentational shared UI in `src/components/ui/`; layout/shell/guards in `src/components/layout/` and `src/components/auth/`; providers in `src/components/providers/`.
- **API access:** Always through `@/lib/api/client`. Never import `mockDb` directly from a page/component.
- **Types:** Define/extend domain types in `@/lib/types/models.ts`. Avoid `any`.
- **Validation:** Zod schemas in `@/lib/validation/schemas` with `zodResolver` + `react-hook-form`.
- **Styling:** Tailwind v4 CSS variables in `globals.css` (academic blue design system). Reuse `Button`, `Input`, `Badge`, `Card`, `StatCard`, `DataTable`, `Dialog`, `ConfirmDialog`, `SearchInput`, `Pagination`.
- **Loading/empty/error:** Use `Spinner`, `EmptyState`, `ErrorState`; `DataTable` handles loading/empty automatically.
- **Toasts:** Use `useToast()` from `@/components/providers/ToastProvider`.
- **Strictness:** TypeScript `strict: true`; do not weaken. ESLint `eslint-config-next`; do not disable rules to hide warnings.

---

## 4. Adding a Portal Page

1. Create `src/app/<role>/<feature>/page.tsx` with `"use client"`.
2. Wrap content in `PortalFrame role="<role">`.
3. Add a nav entry to `NAV_BY_ROLE` in `src/lib/nav.ts` if it should appear in the sidebar.
4. Fetch data via `api.<domain>.<method>()` inside `useQuery` with `enabled: !!user`.
5. Handle loading (`Spinner`), empty (`DataTable`/`EmptyState`), and error states.
6. Validate forms with a zod schema from `src/lib/validation/schemas.ts`.

---

## 5. Adding/Changing an API Operation

1. Add the mock implementation to `src/lib/api/mockDb.ts` (returns `Promise`, simulates 220ms latency, throws `ApiError` on failure).
2. The `api` aggregate object in `mockDb.ts` exposes it automatically (no change to `client.ts` needed for mock mode).
3. When implementing the HTTP backend, add the corresponding fetch call to the `httpApi` Proxy in `client.ts`.
4. Add/update TypeScript types in `src/lib/types/models.ts` if the payload shape changes.
5. Add a test file `src/lib/api/<domain>.test.ts` following the existing `*.test.ts` pattern.

---

## 6. Styling Guidelines

- Use the brand colour tokens from `globals.css` (`--color-primary`, `--color-secondary`, semantic tones).
- Buttons: `Button` with `variant` ("primary"\|"secondary"\|"outline"\|"ghost"\|"danger") and `size` ("sm"\|"md"\|"lg").
- Status badges: `StatusBadge` auto-maps status strings to tones.
- Forms: `FormField` + `Input`/`Textarea`/`Select`; show errors and hints.
- Layout: `Card`/`CardHeader`/`CardBody` for content sections; `PageHeader` for page titles.
- Responsive: Tailwind `sm:`/`md:`/`lg:` prefixes; `PortalShell` sidebar collapses on mobile.

---

## 7. Accessibility

- Semantic HTML (`<section>`, `<table>`, `<button>`, `<label>`, `<nav>`, `<main>`).
- Visible focus rings on all interactive elements (defined in `globals.css`).
- Form fields have associated `<label htmlFor>`.
- Dialogs have `role="dialog"`, `aria-modal="true"`, `aria-label`, close on Escape and backdrop click, trap Tab focus within the panel, and restore focus to the trigger on close.
- Toast notifications use `role="status"`.
- Icon buttons use `aria-label`.

---

## 8. Pull Request / Handover Checklist

- [ ] `npx tsc --noEmit` → 0 errors
- [ ] `npm run lint` → 0 errors
- [ ] `npm run test` → all passing
- [ ] `npm run build` → success
- [ ] New components reuse `src/components/ui/` primitives
- [ ] API calls go through `@/lib/api/client`
- [ ] No `any` types where a model exists
- [ ] No `.env*` secrets committed
- [ ] No machine-specific absolute paths
- [ ] Role-based navigation consistent with `NAV_BY_ROLE`
