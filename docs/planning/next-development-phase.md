# Next Development Phase

## Immediate Sequence

1. Provision PostgreSQL locally or in CI.
2. Run and resolve the PostgreSQL API suite.
3. Reconcile and validate domain schema compatibility.
4. Decide whether organization/admin roles are approved or remain unsupported.
5. Start Django and Next.js together in HTTP mode.
6. Execute authenticated role workflows and endpoint permission tests.
7. Add browser E2E and responsive regression tests.
8. Perform Supabase readiness review only after protected metadata approval.

## Production Exit Criteria

- PostgreSQL suite passes without schema fabrication masking failures.
- Protected schema comparison passes against approved metadata.
- Live auth, CSRF, refresh, logout, and role permissions pass.
- Critical frontend workflows pass over HTTP mode.
- Production build, lint, typecheck, tests, and dependency audit pass.
- Supabase status is documented as connected only after a real approved connection test.
