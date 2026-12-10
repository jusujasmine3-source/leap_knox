# Digital LEAP — Final Target System Architecture

**Status: DESIGN ONLY. No implementation, migration, or database change is authorized by this document.**

All schema changes described below are **PROPOSED — NOT APPROVED**. Existing Supabase tables, records, IDs, constraints, and foreign keys are to be preserved. This document distinguishes verified facts from proposed design and open decisions; it does not assert that any proposal has been applied.

## 1. Goals and design principles

- Integrate the Next.js 16.5.0 / React 19.3.1 / TypeScript frontend with a Python / Django / Django REST Framework API and Supabase-hosted PostgreSQL.
- Preserve the existing 14 public domain tables and their BIGINT keys and foreign-key relationships.
- Use one canonical identity source: the existing `public.users` table. Do not create a replacement domain user table.
- Map existing domain tables as unmanaged Django models until a specific table is deliberately approved for Django ownership.
- Put all browser-facing data normalization in DRF serializers/adapters rather than renaming or recreating database tables.
- Keep credentials, database access, password verification, authorization, and file signing on trusted server-side components.
- Treat all frontend roles, status translations, and new schema elements as proposals until their database constraints and business rules are approved.

## 2. Target topology

```text
 Browser
   | HTTPS; typed TypeScript UI; HttpOnly session/JWT cookies
   v
 Next.js 16.5 / React 19.3
   | same-origin server-side BFF/proxy (preferred)
   | or restricted HTTPS API calls with exact CORS origins
   v
 Django REST Framework API (/api/v1)
   | authentication, serializers, validation, role/object permissions
   | application services and audit events
   +------------------------------+
   |                              |
   v                              v
 Supabase PostgreSQL         Supabase Storage
 existing domain tables      private report/CV objects
 + approved additive tables  short-lived signed URLs
```

The browser must never connect directly to PostgreSQL or receive database credentials or Supabase service-role secrets. Django is the only domain-data writer. Use a least-privilege database role and TLS. If Supabase Storage is selected, keep uploaded objects private and authorize each upload/download through the API.

### Responsibilities

| Component | Responsibility |
|---|---|
| Next.js UI | Pages, forms, client-side validation, loading/empty/error states, typed API client |
| Next.js BFF (recommended) | Same-origin proxy, cookie handling, CSRF boundary, request correlation; no domain business rules |
| Django / DRF | Authentication, authorization, business workflows, schema adapters, consistent API contract |
| Existing Supabase tables | System of record for the existing users, profiles, internships, applications, placements, reports, evaluations, notifications, approvals, audit, and attendance data |
| Approved additive tables | Normalized feature support not represented by the existing schema |
| Supabase Storage | Optional private object storage for CVs and report files; metadata remains associated through existing URL fields or approved metadata fields |

## 3. Database architecture

### 3.1 Existing-table integration

All rows below are existing tables. Django should map each using its exact `db_table`, existing column names (`db_column` where Python names differ), BIGINT key types, and `managed = False`. These models describe the database; they do not authorize DDL or make Django the owner of the existing tables.

| Existing table | Verified key / relationship summary | Target Django/API responsibility |
|---|---|---|
| `users` | BIGINT identity-always PK; email is unique; role has a check constraint currently permitting `student`, `coordinator`, `supervisor`; profile, notification, approval, and audit references originate here | Canonical custom authentication model mapped to `users`; preserve `full_name`, `password_hash`, `account_status`, timestamps, and database role constraint |
| `student_profiles` | BIGINT PK is also FK `id -> users.id`; not generated independently | Student profile fields; preserve text department/programme values until an approved normalization plan |
| `coordinator_profiles` | BIGINT PK is also FK `id -> users.id`; not generated independently | Coordinator-specific profile; referenced by application review, placement assignment, and approvals |
| `supervisor_profiles` | BIGINT PK is also FK `id -> users.id`; not generated independently | Supervisor-specific profile; referenced by placements, reports, evaluations, and attendance |
| `organisations` | BIGINT identity-always PK | Organization details; do not treat as an account until an approved user relationship exists |
| `internships` | BIGINT identity-always PK; `organisation_id -> organisations.id` | Opportunity API resource; organization details are joined through the existing FK |
| `applications` | BIGINT identity-always PK; student FK targets `student_profiles.id`, opportunity FK targets `internships.id`, reviewer FK targets `coordinator_profiles.id`; unique student/opportunity pair exists | Application workflow; preserve existing uniqueness and references |
| `placements` | BIGINT identity-always PK; references applications, student profiles, organizations, supervisor profiles, and coordinator profiles | Placement workflow; preserve nullable application relationship and date constraint as found |
| `reports` | BIGINT identity-always PK; references placements, student profiles, and supervisor profiles | Report submissions/reviews; map existing report content/file/status fields via serializer |
| `evaluations` | BIGINT identity-always PK; references placements, student profiles, and supervisor profiles | Assessment summary; map existing score, strengths, weaknesses, recommendations, comments, and status; do not assume JSON criterion scores exist |
| `notifications` | BIGINT identity-always PK; `user_id -> users.id` | User notifications; map `notification_type` and `is_read`; derive client navigation href in the API if possible |
| `account_approvals` | BIGINT identity-always PK; references `users.id` and `coordinator_profiles.id` | Existing approval history; map as unmanaged model and enforce approver authorization in service layer |
| `audit_logs` | BIGINT identity-always PK; `user_id -> users.id` | Append-only application audit record access, with appropriately restricted read access |
| `student_attendance` | BIGINT identity-always PK; references placements, student profiles, and supervisor profiles | Attendance record; do not reinterpret it as a supervision visit |

The exact full column lists and PostgreSQL types belong to the preceding read-only schema audit. Before model mapping is implemented, verify them again against the live schema in read-only mode; this architecture does not replace that column-by-column implementation checklist.

### 3.2 Relationship preservation

Preserve the audited foreign-key paths exactly:

```text
student_profiles.id      -> users.id
coordinator_profiles.id  -> users.id
supervisor_profiles.id   -> users.id
internships.organisation_id -> organisations.id
applications.student_id -> student_profiles.id
applications.internship_id -> internships.id
applications.reviewed_by -> coordinator_profiles.id
placements.application_id -> applications.id
placements.student_id   -> student_profiles.id
placements.organisation_id -> organisations.id
placements.supervisor_id -> supervisor_profiles.id
placements.assigned_by  -> coordinator_profiles.id
reports.placement_id    -> placements.id
reports.student_id      -> student_profiles.id
reports.reviewed_by     -> supervisor_profiles.id
evaluations.placement_id -> placements.id
evaluations.student_id  -> student_profiles.id
evaluations.supervisor_id -> supervisor_profiles.id
notifications.user_id   -> users.id
account_approvals.user_id -> users.id
account_approvals.coordinator_id -> coordinator_profiles.id
audit_logs.user_id      -> users.id
student_attendance.placement_id -> placements.id
student_attendance.student_id -> student_profiles.id
student_attendance.recorded_by -> supervisor_profiles.id
```

No API or ORM shortcut should change those database targets to `users.id` where the existing FK targets a profile table. Serializers may expose the associated user identity alongside the profile identity, but must label both clearly and retain referential integrity.

### 3.3 BIGINT primary-key strategy

- Existing identity-always tables use a Django `BigAutoField`-compatible BIGINT PK, with no attempt to insert caller-supplied values. The database remains responsible for generated IDs.
- `student_profiles`, `coordinator_profiles`, and `supervisor_profiles` use a non-generated `BigIntegerField(primary_key=True)` mapped to `id`; the value must equal the related `users.id`.
- All existing FK fields use BIGINT-compatible Django fields and point to the exact related table/column.
- The frontend will receive BIGINT IDs as decimal strings. This avoids JavaScript precision loss for PostgreSQL BIGINT values and avoids converting identifiers to UUIDs.
- Do not add a UUID-to-BIGINT conversion, replace sequences, reset sequences, or renumber records.

### 3.4 Proposed additive schema

Every item in this subsection is **PROPOSED — NOT APPROVED**. No item should be created or backfilled until the business decision, exact constraints, migration SQL, backup, and staging test are approved.

| Proposed element | Why it is needed | Design and preservation notes |
|---|---|---|
| `departments` table | Current student department/programme data is text; frontend needs managed reference lists and department administration | BIGINT identity PK, unique stable code, name, active flag, timestamps. Keep current text columns during transition; do not silently replace them |
| `programmes` table | Frontend needs programme catalog, department relationship, code, and duration | BIGINT identity PK; FK to proposed `departments`; unique code and department-scoped rules. Keep old profile text values until an approved reconciliation/backfill plan |
| Optional profile department/programme BIGINT FKs | Stable joins are needed after reference data has been curated | Add nullable FK columns first; backfill only through a reviewed exact-match mapping; validate counts and exceptions; dual-read/compare; only consider making required or retiring text columns in a separate approval |
| `organisation_memberships` table | Existing `organisations` has no verified user FK, but the UI requires organization login and organization-scoped access | BIGINT identity PK, user FK to `users`, organization FK to `organisations`, membership role/status, created/approved timestamps; unique active membership policy to be decided. Never infer a user from matching email alone |
| `supervision_visits` table | Attendance is not a visit and cannot store visit mode, observations, rating, or visit timestamp | BIGINT identity PK; FKs to placement, student profile, supervisor profile; visit timestamp, mode, observations, nullable rating, created timestamp. Consider deriving student from placement rather than duplicating it, subject to verified consistency rules |
| `assessment_criteria` table | Current evaluations lack a configurable criteria catalog and weights | BIGINT identity PK; stable code/name, description, weight, active/version metadata, and the intended scope (programme, department, or global) must be decided |
| `evaluation_criterion_scores` table | Frontend's `criteria: Record<string, number>` requires individual criterion scores that are not established in the existing evaluation columns | FK to existing `evaluations` and proposed criteria; score and optional comment; unique evaluation/criterion pair. Preserve the existing evaluation aggregate columns |
| `system_policies` table | Policy pages currently contain placeholders and there is no verified policy table | Key, typed value, version, effective dates, editor/approver and audit metadata. Define allowed keys, value schema, and approval workflow before creation |
| `users.role` check constraint expansion OR alternative account-role design | Frontend includes organization/admin roles while existing role constraint only allows student/coordinator/supervisor | **Decision required.** Preferred simple model: approved expansion for `organization` and `admin`, preserving all current values. Alternative: separate role-grant records and custom Django authorization, with an explicit design for required `users.role` on new accounts. Do not write either new role into the existing constraint before approval |
| `account_status` constraint/values change, if needed | Registration, approval, suspension, and activation need consistent state transitions | First inspect exact existing check/default semantics. Reuse compatible values if confirmed; otherwise propose an additive-compatible constraint change only after approval. No status values are assumed here |

Fields that should be derived instead of stored unless requirements prove otherwise:

- `filledPositions`: count eligible placements for an opportunity under an approved status rule.
- `organizationName`, `studentName`, `supervisorName`: join related records and format through serializers.
- Notification `href`: derive from notification type and related resource if a safe mapping exists; otherwise return no href.
- `profileCompleted`: derive from required profile fields until a durable workflow requirement justifies a stored field.
- Organization contact identity: derive from an approved membership/contact relation; do not fabricate it from an organization email.
- Frontend `avatarColor`: presentation default, not a required database column.

## 4. Accounts, roles, and authentication

### 4.1 Canonical user model

Use one custom Django user mapped to `public.users`; do not keep the current UUID `AbstractUser` table model as a second identity system. The implementation must account for the existing schema: BIGINT `id`, `full_name`, `email`, nullable `password_hash`, constrained `role`, and `account_status`. Django `is_staff`, `is_superuser`, username, and split first/last names are not automatically present in that table. They require explicit adapter properties, approved separate authorization state, or an approved schema extension; they must not be assumed database columns.

The current Supabase table had zero users during the read-only investigation. Therefore:

- Password-hash format compatibility is **unverified**; there was no stored hash to inspect.
- Do not claim Django `check_password()` can verify existing hashes without evidence.
- New passwords should be hashed using Django's configured password hasher. If populated accounts later prove to use a different format, choose an approved compatible hasher or a reset/rehash flow; never log, export, or expose hashes.
- Registration/profile creation must run transactionally: create the user, obtain its database-generated BIGINT ID, then create the selected profile with `profile.id = user.id`. Do not create a second independently generated profile ID.

### 4.2 Role decision and role mapping

Verified PostgreSQL role values are currently limited to `student`, `coordinator`, and `supervisor`. The frontend's `organization` and `admin` values do not fit that constraint.

Recommended target:

1. Keep students, coordinators, and supervisors represented by their existing `users.role` values and matching profile rows.
2. Add organization accounts only after an approved schema decision: either extend the role check to include `organization` and add `organisation_memberships`, or select and document a separate account-role model that does not mislabel the required `users.role`.
3. Add administrator authorization only through an explicitly approved role design. A dedicated `admin` value in the check constraint is one option; Django groups/permissions are another, but require a deliberate BIGINT-compatible custom-user integration and a way to provision/derive staff/superuser access.
4. Do not assume Django `Group` alone solves role creation: the existing database role field remains required and constrained, and the existing user table lacks Django's standard staff/superuser columns.

Every effective role is server-derived. Never trust a client-supplied role, organization ID, reviewer ID, or `active` flag. Enforce object-level rules even when a user can list the resource type.

### 4.3 Account workflows

```text
Student self-registration
  -> validate email and student details
  -> transactionally create users(role=student) + student_profiles(id=users.id)
  -> apply verified account_status / existing approval rules
  -> issue session only when account is eligible

Coordinator / supervisor provisioning
  -> authorized administrator provisions account
  -> create matching coordinator_profiles / supervisor_profiles row
  -> record approval/audit event
  -> activate after the configured verification step

Organization registration (blocked on schema decision)
  -> collect organization details and designated account contact
  -> create or select organisations row under approved deduplication rules
  -> create organization user + organisation_memberships
  -> use account_approvals if its verified columns/decision semantics support the workflow
  -> activate membership/account only after authorized review

Administrator provisioning (blocked on role decision)
  -> out-of-band bootstrap by authorized operator; no public admin signup
  -> assign approved admin authorization
  -> require MFA/strong credential policy and audit all privileged actions
```

The exact `account_status` values and `account_approvals.decision` values must be read from live constraints before implementation. Pending, approved, rejected, suspended, and reactivation transitions are policy concepts, not verified enum values.

### 4.4 JWT/session strategy

- Prefer a same-origin Next.js BFF with short-lived access credentials and rotating refresh credentials in `HttpOnly`, `Secure`, appropriately `SameSite` cookies. Never persist bearer or refresh tokens in `localStorage` or `sessionStorage`.
- If DRF is called directly from the browser, define a custom cookie-JWT authentication/CSRF policy or use a rigorously secured Authorization-header flow. Apply CSRF protection to cookie-authenticated state-changing requests.
- Use refresh rotation and blacklist only if the approved framework migration baseline includes the Simple JWT blacklist tables. Logout must revoke/blacklist the refresh token where supported.
- Use generic login failure messages, rate limiting, account enumeration protections, password validation, and audit events without credentials or token values.
- Account suspension and role changes must invalidate or re-evaluate existing authorization; do not rely solely on stale JWT role claims.

## 5. Missing-feature architecture

| Feature | Existing database support | Target design | Approval / dependency |
|---|---|---|---|
| Departments | `student_profiles.department` text; no department table found | Proposed `departments`; initially preserve text and expose it as a legacy value; later nullable FK and controlled reconciliation | New table and optional profile FK are **PROPOSED — NOT APPROVED** |
| Programmes | `student_profiles.programme` text; no programme table found | Proposed `programmes` FK to `departments`; preserve existing text values until mapping is validated | New table and optional profile FK are **PROPOSED — NOT APPROVED** |
| Supervision visits | `student_attendance` exists, but is not a visit log | Dedicated proposed `supervision_visits`; do not transform attendance rows into visits | New table is **PROPOSED — NOT APPROVED** |
| Assessment criteria | `evaluations` stores aggregate/qualitative fields; criteria JSON is not verified | Keep `evaluations` as the assessment record; proposed criteria catalog and criterion score rows | New tables are **PROPOSED — NOT APPROVED** |
| Policy management | No policy table found; frontend has placeholders | Proposed versioned `system_policies`, or explicitly selected deployment configuration for non-user-editable values | New table or management mechanism requires decision; table is **PROPOSED — NOT APPROVED** |
| Organization accounts | `organisations` and internship FK exist; no user-to-organization FK or organization role | Proposed `organisation_memberships`; role constraint strategy must be decided before registration | New table and any role constraint modification are **PROPOSED — NOT APPROVED** |
| Admin accounts | `account_approvals` and `audit_logs` exist; existing role check excludes admin | Provision out-of-band; use an approved admin role/permission design; audit privileged operations | Any role/schema change is **PROPOSED — NOT APPROVED** |

Do not normalize text department/programme data by fuzzy matching. A migration must produce a reviewed mapping report, unresolved-value list, and reversible/retained source values before any backfill.

## 6. Django application architecture

Keep the existing modular app organization, but replace current UUID-based domain ownership with explicit mappings before any live integration. This is the target organization, not a statement that current models already conform.

```text
backend/
  leap_backend/             settings, URL root, exception handling, API schema
  apps/
    accounts/               mapped User, profiles, auth services, account permissions
    academics/              existing profile text adapters; proposed departments/programmes
    organizations/          mapped organisations; proposed memberships and approvals
    opportunities/          mapped internships and opportunity services
    applications/           mapped applications and review/withdrawal services
    placements/             mapped placements and confirmation/assignment services
    supervision/            mapped attendance; proposed visits
    reports/                mapped reports, upload metadata and review services
    assessments/             mapped evaluations; proposed criteria and score adapters
    notifications/          mapped notifications and delivery/read services
    administration/         account_approvals, audit_logs, policy and admin workflows
    analytics/              scoped read models/aggregates; no duplicate source tables
  common/
    permissions/             reusable role/object-scope rules
    pagination/              consistent page envelope
    storage/                  private file upload/download adapter
    api/                      camelCase boundary, errors, request IDs
```

### Model ownership policy

**Unmanaged existing domain models:** `User`, the three profiles, organization, internship, application, placement, report, evaluation, notification, account approval, audit log, and attendance mappings. Use `managed = False`, exact table names, exact column mappings, and BIGINT FK types. `managed=False` prevents Django migrations from creating these tables; it does not prevent ORM writes. Write access must still be constrained by service and database permissions.

**Managed only after approval:** Django framework tables (`django_content_type`, auth groups/permissions and through tables, sessions, admin log, migration history), token blacklist tables, and each separately approved new domain table. Do not make a current UUID domain model managed against Supabase.

### Serializers, views, and services

- Serializers translate between existing snake_case columns and stable frontend camelCase contracts. They validate values against verified database constraints and avoid leaking `password_hash`, internal audit details, or private file paths.
- Views/viewsets remain thin: authenticate, apply queryset scope, validate serializer, invoke a service, and serialize a result.
- Services own cross-table transactions: registration/profile creation, application review, placement assignment/confirmation, report review, evaluations, approval, suspension, and notification creation.
- Use `transaction.atomic()` for multi-row domain operations. Never rely on client-provided foreign keys as authorization evidence.
- Analytics use scoped aggregate queries over existing records; cache only if invalidation and data freshness are defined.

### Proposed API surface

All endpoints are versioned under `/api/v1/`. Exact route naming can follow the existing client routes, subject to a generated OpenAPI contract.

| Area | Routes (illustrative) | Access |
|---|---|---|
| Authentication | `POST /auth/login/`, `/auth/register/`, `/auth/refresh/`, `/auth/logout/`; `GET /auth/me/`; password reset/activation routes | Public for login/register/reset; account state gates session issuance |
| Reference data | `GET /departments/`, `/programmes/` | Authenticated; admin write routes only after reference tables are approved |
| Students / organizations | `GET/PATCH /students/{id}/`; `GET/PATCH /organizations/{id}/` | Self or authorized staff; organization endpoints require approved membership model |
| Opportunities | `GET/POST /opportunities/`, `GET/PATCH /opportunities/{id}/` | Public-to-authenticated read policy to decide; writes scoped to organization/coordinator |
| Applications | `GET/POST /applications/`; `POST /applications/{id}/withdraw/`, `/review/` | Student owns create/withdraw; coordinator scope controls review |
| Placements | `GET /placements/`; `POST /placements/{id}/assign_supervisor/`, `/confirm/`, `/decline/` | Student/supervisor/coordinator/org scopes; action-specific checks |
| Visits | `GET/POST /visits/` | Supervisor owns create; student and coordinator see only permitted records; requires proposed table |
| Reports | `GET/POST /reports/`; `POST /reports/{id}/review/` | Student submits own; assigned supervisor reviews |
| Assessments | `GET/POST /assessments/` | Assigned supervisor writes; student reads permitted result; existing evaluation fields mapped |
| Notifications | `GET /notifications/`; `POST /notifications/{id}/mark_read/`, `/mark_all_read/` | Authenticated user can access own notifications only |
| Administration | `/admin/users/`, `/admin/approvals/`, `/admin/departments/`, `/admin/programmes/`, `/admin/policies/` | Explicit admin/staff permission; no public self-assignment |
| Analytics | `GET /analytics/dashboard/` | Role- and organization-scoped aggregates |

Use explicit DRF permission classes for both role and object ownership, plus queryset filtering. A hidden frontend control is not authorization.

## 7. Frontend/API contract

### 7.1 TypeScript compatibility and normalization

The current frontend types in `frontend/src/lib/types/models.ts` define string IDs and camelCase fields. Keep those stable at the UI boundary and adapt database representations in DRF:

| Frontend contract | Existing data / mismatch | API adapter rule |
|---|---|---|
| `User.id`, entity IDs are `string` | PostgreSQL IDs are BIGINT, while current Django models use UUID | Serialize every identifier as a decimal string; never emit UUID for these existing rows |
| `User.firstName` / `lastName` | Existing `users.full_name` is a single text field | Return a documented display-name decomposition, and preserve a `displayName` contract if UI needs the exact stored string; do not split and overwrite the source value |
| `User.role` includes five roles | Database role constraint currently allows three | Emit effective API role only after the account-role design is approved; never return a frontend-only role based on client input |
| `User.active` | Existing account status is richer than boolean | Derive active only from verified allowed status values; return status separately if the client needs pending/suspended distinctions |
| `avatarColor`, `createdAt` | Color is presentation-only; timestamps may be nullable | Derive a stable presentation color; serialize timestamps as ISO-8601 UTC and document nullable handling |
| `Student.departmentId`, `programmeId` | Existing profile fields are text, not verified FKs | Until reference tables and backfill are approved, expose legacy names/codes through a compatibility field; do not invent IDs |
| `Coordinator.departmentScope` | Coordinator profile exists; exact scope representation must follow verified columns | Normalize verified relations to string IDs; otherwise expose an explicit legacy/empty scope only if product approves |
| `OrganizationProfile.contactName` | No verified organization-user relationship | Return only if stored/derivable from an approved membership; otherwise mark unavailable rather than fabricate it |
| Opportunity `filledPositions` | Can be derived from related placements; must define qualifying statuses | Compute using an approved status rule; do not persist a duplicate counter initially |
| Application/placement/report IDs and names | Existing schema uses BIGINT IDs and profile FKs | Serialize related display names and IDs from joined profiles; preserve relationship source semantics |
| `SupervisionVisit` | No existing visit table; attendance is not equivalent | Endpoint unavailable until proposed visit table is approved and deployed |
| `Assessment.criteria` | Existing evaluations do not establish criterion-score JSON | Return available aggregate fields; criteria collection requires approved criterion/score tables or an approved alternative |
| `AppNotification.href` | No verified href column | Omit or derive through a safe resource-route mapping; do not require a schema column solely for navigation |

### 7.2 Wire format

- API responses use camelCase JSON matching TypeScript domain contracts; database and internal Python names may remain snake_case.
- Requests use the same camelCase field names as TypeScript. The API boundary converts once, validates, then maps to model fields. Avoid a client that sometimes sends `snake_case` and sometimes `camelCase`.
- IDs are strings on all requests and responses. Date-times are ISO-8601 UTC; date-only values are `YYYY-MM-DD`; nullable values are explicit `null` where the interface declares nullable.
- Do not expose password hash, refresh/access token values in JSON when cookie-based auth is selected, or raw database exception text.
- Use one envelope for paginated collections: `{"count": 0, "next": null, "previous": null, "results": []}`. Detail/create/update responses return the resource object. Document filters, search, ordering, and page parameters in OpenAPI.
- Validation and application errors use a consistent shape, e.g. `{"detail":"Request validation failed.","code":"validation_error","fields":{"email":["Enter a valid email address."]}}`. Never put stack traces, SQL, credentials, or personal data in error messages.

### 7.3 Authentication and files

- Frontend API calls use the same-origin BFF or a centralized client with cookie credentials and CSRF handling. The current demo `sessionStorage` token behavior is not the target production design.
- Login/register responses return the normalized `user`; token material is set in secure cookies rather than returned as a client-readable token under the preferred design.
- Use multipart upload endpoints with size/type limits, malware-scanning policy, private object keys, and ownership checks. Persist only approved object references/URLs in the existing report/CV fields.
- Downloads are authorized by Django and delivered via short-lived signed URLs or a controlled streaming endpoint. Do not expose public buckets or long-lived signed URLs.

## 8. Migration and deployment plan

No migration should be generated or run as part of this design phase. Each stage below requires review and explicit approval before it touches Supabase.

### 8.1 Dependency diagram

```text
Existing public.users (BIGINT; unmanaged mapping)
                 |
                 +--> custom Django user migration state (no domain-table DDL)
                           |
        +------------------+-----------------------+
        |                  |                       |
 contenttypes          auth groups/permissions   sessions
        |                  |                       |
        +---------> admin log / Django admin <-----+
                           |
                 Simple JWT blacklist
                 (only if logout/revocation
                  uses persisted blacklist)

Existing domain tables: unmanaged mappings; no CreateModel DDL.
Approved additive domain tables: separate migrations, only after approval.
```

`django.contrib.admin`, auth, contenttypes, and Simple JWT have migration dependencies on the configured custom user or content types. Sessions do not require a user FK by default. Exact dependencies must be confirmed from the installed package versions and generated migration graph at implementation time.

### 8.2 Stages

1. **Freeze and verify baseline (read-only):** take a provider-approved backup/snapshot; record schema-only inventory, constraints, indexes, identity definitions, migration history, and row counts. Never export personal records for this step.
2. **Model mapping in code (not against production):** replace UUID domain definitions with BIGINT-compatible unmanaged models and exact `db_table`/`db_column` declarations. Confirm all 14 mappings and all 25 audited FKs in a disposable/staging environment.
3. **Migration-state design:** configure the custom user before framework migration generation. Generate/review the graph in isolation. Unmanaged model state must produce no DDL for existing tables. Inspect `migrate --plan` and SQL output; reject any domain `CreateModel`, `DeleteModel`, `AlterField`, rename, or destructive SQL.
4. **Framework baseline proposal:** enumerate required framework tables (`django_migrations`, content types, auth groups/permissions and user relation tables, sessions, admin log, optional token blacklist). Apply only after explicit approval and only to a restored staging clone first. Do not use blanket `--fake` as a shortcut.
5. **Application read-only integration:** implement safe serializers and scoped GET endpoints; compare results to schema metadata and synthetic fixtures. Do not query or expose real personal rows in reports/tests.
6. **Authentication validation:** after a password policy is approved, test new synthetic accounts and a verified hash format. Existing password compatibility remains unknown until non-sensitive format metadata becomes available.
7. **Additive feature migrations:** each proposed table/constraint/FK has its own reviewed migration, precondition check, backup, rollback design, and staging acceptance. Use expand/backfill/validate/contract for any existing-column transition; do not drop legacy columns in the same release.
8. **Frontend integration:** lock OpenAPI and TypeScript contracts, then switch the API client to HTTP mode. Test role-scoped workflows using synthetic test accounts only.
9. **Production rollout:** deploy backward-compatible API first, take and verify a restorable backup, apply approved additive migrations in a maintenance window, deploy frontend/API feature flags gradually, monitor errors and audit logs, and retain a tested rollback path.

### 8.3 Rollback and data preservation

- A backup is not a rollback plan until restoration has been tested on an isolated environment.
- Prefer application rollback plus additive schema retention. Do not reverse migrations that would drop data or tables automatically.
- For failed additive changes, disable the feature and preserve the table/data while diagnosing; remove schema only through a separate explicit approval.
- Backfills must be idempotent, chunked, logged without personal data, and validated by counts/checksums and exception reports. Never overwrite source values without an approved reconciliation.
- Never reset sequences, truncate tables, rebuild existing tables, or run destructive schema operations as an integration shortcut.
- Store migration SQL, approval reference, pre/post schema diff, backup reference, and validation evidence in the change record.

## 9. Security and operational controls

- Keep `DATABASE_URL`, Django secret key, JWT signing key, storage credentials, and email credentials in server-side secret management; never put them in a browser bundle, logs, documents, or error responses.
- Use TLS for application-to-database connections and HTTPS for browser/API traffic. Restrict CORS to known origins when direct browser access is used.
- Use separate least-privilege roles for application runtime and migration execution where operationally supported. Runtime credentials should not have unnecessary DDL privileges.
- Enforce authentication, role permissions, row/object ownership, and field-level write restrictions in DRF and service methods.
- Validate all inputs; rate-limit login/reset/registration and sensitive actions; protect cookie-authenticated endpoints against CSRF.
- Redact personal data from logs; never log passwords, password hashes, JWTs, signed storage URLs, or full connection strings.
- Use append-only audit events for approvals, role changes, account suspension, placement decisions, assessment changes, and privileged access; preserve the existing `audit_logs` structure and retention rules.
- Apply security headers, dependency updates, backup encryption/retention, secret rotation, and monitoring. Define incident response and data-retention policies before production launch.

## 10. Risks and unresolved decisions

| Risk / decision | Current evidence | Required resolution |
|---|---|---|
| Existing password compatibility | `users` was empty at the time of the prior audit; no stored hash format was available | Approve hasher/reset policy and verify only safe format metadata when applicable |
| Organization and admin roles | Existing check allows three roles; frontend defines five | Approve role-constraint expansion or a fully specified separate authorization model |
| Organization identity relationship | No existing `organisations` to `users` FK | Approve membership cardinality, ownership transfer, verification, and contact rules |
| Status semantics | Account/opportunity/application/etc. status strings exist but all allowed values and transitions were not established here | Inventory constraints and current application behavior; approve canonical transition map before normalization |
| Departments/programmes | Existing student values are text | Decide authoritative catalog, codes, legacy-value reconciliation, and timing of optional FKs |
| Assessment criteria | Existing evaluations contain summary/qualitative fields; frontend expects criteria map | Approve criterion scope, weights/versioning, score range, and whether criterion-level scores are required |
| Supervision visits | No dedicated table; attendance is not equivalent | Approve visit fields, privacy/retention, and whether student FK is derived or stored |
| Policies | No verified policy table | Decide whether values are operational configuration or user-managed/versioned policy records |
| Django framework tables | No `django_migrations` history was found in the prior audit | Approve baseline tables and deployment process; verify custom-user dependencies and actual SQL |
| Existing Django code | Current models use UUIDs and include concepts not mapped to Supabase | Do not connect these models to production until the BIGINT/unmanaged mapping is reviewed and tested |
| Frontend API mode | Client has a mock adapter and token handling for development | Approve production auth transport, stable wire contract, and feature-by-feature cutover |
| Files | Existing URL columns are present for some documents; storage lifecycle is not fully established | Select private storage, scanning, retention, access, and migration policy |
| Pooler/runtime behavior | Supabase transaction pooler was previously used | Validate driver/pooler compatibility and connection settings in staging; do not infer this architecture document proves current transport behavior |

## 11. Recommended implementation order after approval

1. Approve role/account architecture, password policy, status transitions, department/programme ownership, and assessment/visit requirements.
2. Reconfirm live schema metadata read-only and freeze a versioned compatibility matrix for all columns and constraints.
3. Redesign custom user and existing domain models as BIGINT-compatible unmanaged mappings; preserve all existing table/FK names.
4. Build schema validation tests and authentication tests with synthetic data; do not infer password compatibility.
5. Implement the API serializers, role/object permissions, and read-only endpoints first.
6. Implement transactional workflows only where the existing schema supports them and after operation-specific authorization and constraints are tested.
7. Approve and stage framework migration baseline separately from domain changes; inspect exact migration plan and SQL.
8. Approve additive tables/constraints individually; migrate and test in a restored Supabase staging environment.
9. Align TypeScript API types and cookie-based auth client; switch workflows from mock to HTTP incrementally.
10. Conduct end-to-end testing with synthetic accounts, backup/restore rehearsal, security review, monitoring setup, and written production go-live approval.

## 12. Approval boundary

This architecture is a proposal only. The following remain unapproved: any change to `users.role` or account-status constraints; organization memberships; departments/programmes or profile FKs; supervision visits; assessment criteria/scores; policy tables; Django framework/session/admin/JWT-blacklist tables; and any data backfill. No existing records, schema, constraints, or migration history may be altered until the specific change and its deployment plan are explicitly approved.
