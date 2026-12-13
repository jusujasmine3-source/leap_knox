# Migration Strategy

- Never run legacy per-app migrations against Supabase.
- Use `leap_backend.supabase_settings` only for authorized deployment.
- Preserve externally managed domain tables with `managed = False`.
- Use the account Supabase migration module for Django auth/custom-user compatibility only.
- Reconcile protected schema metadata before any migration approval.
- Execute schema changes only through an explicit migration plan reviewed by the database owner.
