# Recommended Improvements

1. Add a CI-enforced PostgreSQL test database so API suites execute automatically.
2. Add Playwright end-to-end tests for login, role routing, CRUD, logout, and mobile layouts.
3. Replace unimplemented mock-mode routes with explicit feature flags or remove unsupported navigation entries until HTTP behavior exists.
4. Validate organization/admin roles against an approved schema before exposing those workflows.
5. Add API contract snapshot/OpenAPI validation tests to prevent frontend/backend drift.
6. Add query timing and N+1 logging to database-backed list endpoints.
7. Add structured application logging and request IDs.
8. Document and test cross-origin cookie configuration for production deployments.
