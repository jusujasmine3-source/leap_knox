# Digital LEAP Final Pre-Implementation Report

Status: Read-only investigation complete. No project implementation or database changes are approved.

## Summary

| Area | Status | Result |
|---|---|---|
| Password hashes | NEEDS REVIEW | The `users` table currently has zero rows, so compatibility cannot be established |
| Primary keys | PASS | Existing ID types, identity generation and sequences were verified |
| Foreign keys | PASS | 25 foreign-key mappings were inspected |
| Profile relationships | PASS | Exact source and target columns identified |
| Organisation accounts | FAIL / NEEDS REVIEW | No organisation-to-user foreign key and no organisation role |
| Admin accounts | FAIL / NEEDS REVIEW | No admin role in the PostgreSQL role constraint |
| Departments/programmes | FAIL | No tables or Django migrations exist for them |
| Supervision visits | FAIL | No dedicated visit table exists |
| Assessment criteria | NEEDS REVIEW | Existing evaluation table is partial and has no JSON criteria |
| Account approvals | PARTIAL | Existing `account_approvals` table exists, but Django has no model |
| Policy management | FAIL | No university policy table exists |
| Migration strategy | NEEDS REVIEW | Framework migration baseline is required; existing domain tables must remain unmanaged |

## 1. Password Compatibility

### Verified

The read-only aggregate inspection found:

- `users` row count: 0
- non-null `password_hash` values: 0
- null `password_hash` values: 0
- PBKDF2 values: 0
- Argon2 values: 0
- bcrypt values: 0
- Django unusable-password values: 0
- other/plain values: 0

This is an empty-database result, not evidence that passwords are Django-compatible.

### Django verification

Django's `check_password()` and `AbstractBaseUser.check_password()` only verify hashes Django or a configured hasher recognizes. A Django encoded hash normally has a prefix such as:

- `pbkdf2_sha256$...`
- `argon2$...`
- `bcrypt_sha256$...`

No such evidence exists because no users or password hashes are present.

### Result

**NEEDS REVIEW:** password compatibility is unverified.

Safe alternatives:

1. Use Django's `check_password()` if new hashes are created by Django.
2. Inspect only a safe format prefix after real accounts are created, without displaying hash values.
3. If existing external hashes are compatible with Django, map `password_hash` with `db_column="password_hash"` and verify on login.
4. If hashes are not Django-compatible, require an approved password-reset/rehash migration.
5. Never copy or expose existing password values.

Django's `set_password()` may be used for new or reset passwords after a compatible model is established.

## 2. BIGINT and ID Generation

### Existing ID definitions

| Table | PostgreSQL type | Identity | Default/sequence |
|---|---|---|---|
| `users` | bigint | `ALWAYS` | `public.users_id_seq` |
| `student_profiles.id` | bigint | no | no sequence; profile ID references user ID |
| `coordinator_profiles.id` | bigint | no | no sequence; profile ID references user ID |
| `supervisor_profiles.id` | bigint | no | no sequence; profile ID references user ID |
| `organisations` | bigint | `ALWAYS` | `public.organisations_id_seq` |
| `internships` | bigint | `ALWAYS` | `public.internships_id_seq` |
| `applications` | bigint | `ALWAYS` | `public.applications_id_seq` |
| `placements` | bigint | `ALWAYS` | `public.placements_id_seq` |
| `reports` | bigint | `ALWAYS` | `public.reports_id_seq` |
| `evaluations` | bigint | `ALWAYS` | `public.evaluations_id_seq` |
| `notifications` | bigint | `ALWAYS` | `public.notifications_id_seq` |
| `account_approvals` | bigint | `ALWAYS` | `public.account_approvals_id_seq` |
| `audit_logs` | bigint | `ALWAYS` | `public.audit_logs_id_seq` |
| `student_attendance` | bigint | `ALWAYS` | `public.student_attendance_id_seq` |

### Django implementation

Use:

- `models.BigAutoField(primary_key=True)` for tables with PostgreSQL identity and sequences.
- `models.BigIntegerField(primary_key=True)` for profile IDs that are explicitly copied from `users.id`.

Do not use UUID primary keys for the integrated domain models.

Use unmanaged models for all existing domain tables:

- `managed = False`
- explicit `db_table`
- existing column names retained unless a Python property or serializer name is needed

The profile models should use:

- `id = BigIntegerField(primary_key=True)`
- `OneToOneField(User, primary_key? no; db_column="id", on_delete=CASCADE, parent_link=False)`

The profile ID does not auto-increment. It must be inserted with the same value as `users.id`.

All foreign-key Django fields must use `ForeignKey` to BIGINT-backed models.

## 3. Exact Profile Relationships

| Source | Source column | Target table | Target column | Delete behavior |
|---|---|---|---|---|
| `student_profiles` | `id` | `users` | `id` | CASCADE |
| `coordinator_profiles` | `id` | `users` | `id` | CASCADE |
| `supervisor_profiles` | `id` | `users` | `id` | CASCADE |
| `internships` | `organisation_id` | `organisations` | `id` | default |
| `applications` | `student_id` | `student_profiles` | `id` | default |
| `applications` | `internship_id` | `internships` | `id` | default |
| `applications` | `reviewed_by` | `coordinator_profiles` | `id` | default |
| `placements` | `application_id` | `applications` | `id` | default |
| `placements` | `student_id` | `student_profiles` | `id` | default |
| `placements` | `organisation_id` | `organisations` | `id` | default |
| `placements` | `supervisor_id` | `supervisor_profiles` | `id` | default |
| `placements` | `assigned_by` | `coordinator_profiles` | `id` | default |
| `reports` | `placement_id` | `placements` | `id` | default |
| `reports` | `student_id` | `student_profiles` | `id` | default |
| `reports` | `reviewed_by` | `supervisor_profiles` | `id` | default |
| `evaluations` | `placement_id` | `placements` | `id` | default |
| `evaluations` | `student_id` | `student_profiles` | `id` | default |
| `evaluations` | `supervisor_id` | `supervisor_profiles` | `id` | default |
| `notifications` | `user_id` | `users` | `id` | CASCADE |
| `account_approvals` | `user_id` | `users` | `id` | default |
| `account_approvals` | `coordinator_id` | `coordinator_profiles` | `id` | default |
| `audit_logs` | `user_id` | `users` | `id` | default |
| `student_attendance` | `placement_id` | `placements` | `id` | default |
| `student_attendance` | `student_id` | `student_profiles` | `id` | default |
| `student_attendance` | `recorded_by` | `supervisor_profiles` | `id` | default |

## 4. Missing Feature Architecture

### Organisation accounts

Existing database support: **FAIL**

- `organisations` exists.
- `users.role` is constrained to existing roles.
- No `organisations.user_id` or organisation-to-user foreign key exists.
- No organisation registration or approval workflow is defined in the existing role constraint.

Existing Django support: **FAIL**

The current `OrganizationProfile` is UUID-based and is not mapped to existing `organisations`.

Existing frontend support: **PASS**

The frontend includes organisation dashboards and navigation.

Required approval:

- Add organisation role support or use an application-level permission mapping.
- Add an organisation-to-user relationship.
- Decide whether organisation users point to a `organisations.id`.
- Define organisation verification and account status behavior.

### Admin accounts

Existing database support: **FAIL**

- No `admin` role in the existing role constraint.
- No Django admin role record exists in Supabase.
- `account_approvals` and `audit_logs` support only part of administration.

Existing Django support: **FAIL**

The current Django model contains an admin role, but this does not match Supabase.

Existing frontend support: **PASS**

Admin navigation and pages exist.

Required approval:

- Decide whether Django adds admin through groups/permissions or PostgreSQL role constraints are widened.
- Preserve existing role constraints until an approved migration is made.

### Department and programme management

Existing database support: **FAIL**

- `student_profiles.department` is text.
- `student_profiles.programme` is text.
- No department or programme table exists.

Existing Django support: **PARTIAL**

The current Django has UUID Department and Programme models with migrations, but they do not map to existing Supabase tables.

Existing frontend support: **PASS**

Department and programme pages exist in the frontend.

Required approval:

- Preserve text fields initially.
- Add department/programme tables only through an approved additive migration.
- Add approved bigint foreign keys if normalized.

### Supervision visits

Existing database support: **FAIL**

- `student_attendance` is attendance metadata, not a visit record.
- No visit date, mode, observations, rating or visit creation fields exist.

Existing Django support: **FAIL**

The current supervision visit model uses UUID IDs and has no existing `db_table`.

Existing frontend support: **PASS**

The frontend has a visit recording page and a visit interface.

Required approval:

- Add a dedicated supervision visit table.
- Include placement, student, supervisor, date, mode, observations, rating and created timestamp.

### Assessment criteria

Existing database support: **PARTIAL**

The `evaluations` table has:

- evaluation type
- performance score
- strengths
- weaknesses
- recommendations
- comments
- status
- evaluated_at

It does not have JSON criteria or weighted criteria.

Existing Django support: **PARTIAL**

The Django Assessment model expects JSON criteria and weighted score fields, but the schema has no matching JSON column.

Existing frontend support: **PARTIAL**

The frontend has criterion fields and placeholder policy values.

Required approval:

- Define whether existing evaluation columns replace the JSON criteria model.
- Add criteria columns or a separate criteria table.
- Define assessment status values and score weighting.

### Account approvals

Existing database support: **PASS**

`account_approvals` includes:

- user
- coordinator
- decision
- remarks
- reviewed_at

Existing Django support: **FAIL**

No AccountApproval Django model exists.

Existing frontend support: **PARTIAL**

Admin user management exists, but account approval UI is not fully connected.

Required approval:

- Add an unmanaged AccountApproval model.
- Define pending/approved/rejected/suspended behavior.
- Map administrator/coordinator permissions.

### Policy management

Existing database support: **FAIL**

No policy or university-settings table exists.

Existing Django support: **FAIL**

The current UniversityPolicy model has no existing table mapping.

Existing frontend support: **PARTIAL**

Settings pages contain placeholder values.

Required approval:

- Add a policy/settings table or approved application-configuration mechanism.
- Decide the confirmed policy values separately from implementation.

## 5. Migration Dependency Plan

The dependency graph is:

```text
Existing BIGINT users table
        |
        v
Custom Unmanaged Django User model
        |
        +--> django.contrib.auth permissions/groups
        |
        +--> django.contrib.admin
        |
        +--> django.contrib.sessions
        |
        +--> django.contrib.contenttypes
        |
        +--> Simple JWT OutstandingToken
        |
        +--> Simple JWT BlacklistedToken
```

Framework migration concerns:

- Django's custom user must be declared before framework migrations are generated.
- `django.contrib.admin` and Simple JWT depend on `settings.AUTH_USER_MODEL`.
- `django.contrib.sessions` is independent of user foreign keys but belongs in the framework baseline.
- `django.contrib.contenttypes` is required for Django auth/admin.
- Existing `users` must remain unmanaged.

Safe establishment sequence:

1. Replace the UUID custom user migration/model definition with a BIGINT existing-table mapping.
2. Mark existing domain models as unmanaged.
3. Create an initial migration state for the custom unmanaged user model.
4. Generate framework-only migrations in an isolated staging database.
5. Review migration SQL and dependencies.
6. Do not create or fake existing domain-table migrations.
7. Add `django_migrations` to Supabase only through the approved migration process.
8. Apply framework migrations only after explicit approval.

No existing domain table should be addressed by `CreateModel`, `DeleteModel`, `AlterField`, or `RunSQL` as part of the initial integration.

## 6. Safe Implementation Sequence

1. Approve the existing-schema integration architecture.
2. Define organisation/admin role mapping and organisation-user association.
3. Decide password format and account-status behavior.
4. Replace UUID user/domain models with BIGINT unmanaged mappings.
5. Map profile models using existing bigint IDs.
6. Add read-only domain serializers and views.
7. Implement authentication against `users.password_hash`.
8. Implement role/permission adapters.
9. Implement camelCase serializers for frontend compatibility.
10. Add missing-domain support only after schema approval.
11. Establish framework migration baseline.
12. Test in staging and against temporary approved records.
13. Apply only explicit Supabase migration approval.

## 7. Database Changes Requiring Explicit Approval

The following changes require explicit database approval:

- Organisation-to-user foreign key.
- Organisation role support.
- Admin role support or dedicated permission design.
- Department and programme tables or normalized foreign keys.
- Supervision visit table.
- Assessment criteria table or JSON/criterion columns.
- Policy management table.
- Notification `href` or route metadata.
- Frontend contact-name and avatar fields.
- Student profile-completed field.
- Profile/student department and programme normalized fields.
- Django framework tables and JWT blacklist tables.
- Any existing status constraint expansion.

No migration or schema change has been generated or applied.
