# Digital LEAP Database Integration Blueprint

Status: Read-only analysis complete. No model, migration, record, or schema changes are approved or included.

## Executive recommendation

Preserve the existing 14 Supabase tables and adapt Django to them.

The primary database architecture should be a hybrid:

- Existing domain tables: Django **unmanaged models** with explicit `db_table` mappings.
- Django framework tables and token-blacklist tables: managed only by an explicitly approved migration baseline.
- Authentication: a Django custom user model mapped to the existing `users` table.
- JWT: remain in Django and Simple JWT, backed by the existing Django-compatible password hash.
- Existing profile tables: unmanaged models or thin proxy/profile adapters.

Do not automatically mark every model unmanaged. Existing application-domain tables should be unmanaged initially. Django-only framework/session/admin tables may be managed in a dedicated migration baseline.

## Existing database structure

The existing public schema contains:

| Table | Primary key | Main foreign keys |
|---|---|---|
| `users` | `bigint id` | none |
| `student_profiles` | `bigint id`, FK to `users(id)` | `users` |
| `coordinator_profiles` | `bigint id`, FK to `users(id)` | `users` |
| `supervisor_profiles` | `bigint id`, FK to `users(id)` | `users` |
| `organisations` | `bigint id` | none |
| `internships` | `bigint id` | `organisations(id)` |
| `applications` | `bigint id` | `student_profiles(id)`, `internships(id)`, `coordinator_profiles(id)` |
| `placements` | `bigint id` | `applications(id)`, `student_profiles(id)`, `organisations(id)`, `supervisor_profiles(id)`, `coordinator_profiles(id)` |
| `reports` | `bigint id` | `placements(id)`, `student_profiles(id)`, `supervisor_profiles(id)` |
| `evaluations` | `bigint id` | `placements(id)`, `student_profiles(id)`, `supervisor_profiles(id)` |
| `notifications` | `bigint id` | `users(id)` |
| `account_approvals` | `bigint id` | `users(id)`, `coordinator_profiles(id)` |
| `audit_logs` | `bigint id` | `users(id)` |
| `student_attendance` | `bigint id` | `placements(id)`, `student_profiles(id)`, `supervisor_profiles(id)` |

## Detailed mapping

### `users`

| Existing column | Existing type | Django field/role | Compatibility |
|---|---|---|---|
| `id` | bigint | User primary key | Requires mapping; Django custom user must use `BigAutoField` or `PositiveBigIntegerField(primary_key=True)` |
| `full_name` | text not null | `first_name` + `last_name` | Split or expose a property |
| `email` | text not null unique | email | Compatible; use normalized unique validation |
| `password_hash` | text nullable | password | Compatible only if stored Django password format; migrate/hash validation required |
| `phone` | text nullable | phone | Compatible |
| `role` | text not null with check constraint | role | Existing roles: student, coordinator, supervisor; frontend/admin organization/admin roles require compatibility decision |
| `account_status` | text not null default | active/account status | Map approved/pending/rejected/suspended |
| `created_at` | timestamptz nullable | date_joined | Compatible after naming |
| `updated_at` | timestamptz nullable | last-updated field | No default Django equivalent required |

### Profile tables

| Existing table | Existing primary key | Frontend/Django concept |
|---|---|---|
| `student_profiles` | `id bigint FK users(id)` | Student profile |
| `coordinator_profiles` | `id bigint FK users(id)` | Coordinator profile |
| `supervisor_profiles` | `id bigint FK users(id)` | Supervisor profile |

No `organisation` role currently exists in the Supabase role check. That is a critical frontend/database compatibility issue.

The existing student profile stores programme, department, year, and academic level in text/integer fields. Django should not add department/programme UUID foreign keys until an approved migration is made.

### `organisations` -> Organization profile

No existing Django `OrganizationProfile` field or table name matches exactly.

The closest existing concept is `organisations`. Required mapping:

| Supabase column | Django concept |
|---|---|
| `organisation_name` | `name` |
| `industry` | `sector` |
| `address`, `city`, `country` | `location` or new composed location property |
| `email` | `contact_email` |
| `phone` | `contact_phone` |
| `description` | `description` |
| `status` | `active/verified` compatibility mapping |

This table should not be created anew.

### `internships` -> Opportunity

| Supabase column | Django concept |
|---|---|
| `organisation_id` | organization profile FK |
| `title` | title |
| `description` | description |
| `location` | location |
| `requirements` | additional description/requirement field |
| `available_positions` | positions |
| `application_deadline` | deadline |
| `status` | status |
| `start_date`, `end_date` | internship period |
| `created_at` | created_at |

Status values are not established in the audit and must not be assumed equivalent to Django draft/published/closed.

### `applications`

| Supabase column | Django concept |
|---|---|
| `student_id` | student profile/user relation |
| `internship_id` | opportunity |
| `cover_letter` | cover_letter |
| `cv_url` | document URL |
| `status` | application status |
| `reviewed_by` | reviewer |
| `review_remarks` | decision_note |
| `submitted_at`, `reviewed_at` | timestamps |

The existing unique constraint on `(student_id, internship_id)` matches the duplicate-application requirement.

### `placements`

Existing placement fields map to Django conceptually but use bigint IDs. The existing application FK is nullable, while the Django model requires application as an essential one-to-one relation.

The existing placement check requires `end_date > start_date`. It should remain as a database constraint.

### `reports`

Supabase has:

- `report_title`
- `report_type`
- `report_content`
- `file_url`
- `status`
- `supervisor_feedback`
- review timestamps

Django currently expects:

- `title`
- `period`
- `content`
- `document_name`
- `feedback`

The models require renamed fields or serializer properties; no table should be renamed.

### `evaluations`

This is the closest existing equivalent to Django Assessment.

| Existing field | Django equivalent |
|---|---|
| `evaluation_type` | missing |
| `performance_score` | `overall_score` |
| `strengths` | missing |
| `weaknesses` | missing |
| `recommendations` | missing |
| `comments` | `feedback` |
| `status` | assessment status |
| `evaluated_at` | completed_at |

There is no existing JSON criteria column. Django's `criteria` field must not be blindly added or assumed.

### `notifications`

Mostly compatible with Django Notification after field-name mapping:

- `notification_type` -> `type`
- `is_read` -> `read`
- `created_at` -> `created_at`
- Missing `href` field in Supabase

### `account_approvals` and `audit_logs`

These have no direct Django model equivalents.

- `account_approvals` should be mapped into account administration or preserved as a separate unmanaged model.
- `audit_logs` should be preserved as an unmanaged audit entity.

### `student_attendance`

No current Django model has an exact equivalent.

It is a required extension if attendance remains in scope. It should initially be unmanaged and exposed through a read-only or separately approved serializer/view.

## Authentication integration proposal

### Recommended approach

Use one custom Django `User` model mapped to existing `users`, with:

- `BigIntegerField(primary_key=True)`
- `db_table = "users"`
- `id` mapping to existing `users.id`
- `full_name` as the stored field
- `email` unique
- `password` mapped conceptually to `password_hash`
- `role` choices compatible with existing and frontend roles
- `active/account_status` properties
- Django-auth framework integration

Important:

- Django AbstractBaseUser/AbstractUser fields must be adapted to existing columns.
- Django's `is_active`, `is_staff`, and `is_superuser` are not present in `users`; use properties or Django-only compatibility fields.
- Existing password hashes must be checked against Django's password verifier before use.
- Do not retain a second Django `accounts_user` table.
- Do not create replacement JWT accounts.

### Password compatibility

If `password_hash` already contains Django-compatible encoded passwords, use Django's `check_password` and `set_password`.

If it contains another format, a controlled password migration or reset is required. Never infer or reinterpret the hash without checking actual non-sensitive format metadata.

### Roles

Existing database roles are currently:

- student
- coordinator
- supervisor

Frontend roles also include:

- organization
- admin

These require an approved schema change or role mapping decision. The safest short-term rule is:

- Preserve existing roles exactly.
- Use Django groups/permissions only for additional application roles.
- Do not widen the existing database role check constraint before approval.

## Architecture recommendation

### Existing domain tables

Use unmanaged models with explicit `db_table`, for example:

- `users`
- `student_profiles`
- `coordinator_profiles`
- `supervisor_profiles`
- `organisations`
- `internships`
- `applications`
- `placements`
- `reports`
- `evaluations`
- `notifications`
- `account_approvals`
- `audit_logs`
- `student_attendance`

Advantages:

- No accidental create/drop/rename behavior.
- Existing IDs and foreign keys remain intact.
- Django can read and write existing data safely.

Disadvantages:

- Migration state does not own these tables.
- Schema evolution requires separately controlled SQL.
- `makemigrations` must be used cautiously and reviewed.

### Django framework tables

After approval, Django's auth/admin/contenttypes/sessions tables may be managed through a migration baseline only if required.

Token blacklist tables should remain Django-managed only if JWT logout/refresh is implemented through Simple JWT.

These tables are not existing Supabase tables and are safe candidates for managed migrations after baseline review.

### Migration baselining

Do not fake initial migrations against the existing Django domain tables.

Use an approved staged process:

1. Map existing tables as unmanaged models.
2. Introduce a Django migration state for framework tables only.
3. Generate no domain-table migrations initially.
4. Verify `migrate --plan`.
5. Apply framework migrations only after staging approval.
6. Add future managed schema changes explicitly and separately.

## Frontend compatibility

### Login

Frontend expects `{ user, token, refresh, expiresAt }`.

The backend can continue to return this shape while sourcing `user` from existing `users` and profile adapters.

### Registration

Frontend currently asks for department UUID and programme UUID. Supabase stores text fields in `student_profiles`.

This mismatch requires an adapter or approved schema change. Do not silently invent UUID departments.

### User roles

Frontend expects organization/admin roles. Supabase currently restricts database roles to student/coordinator/supervisor.

Required change: approved role-check expansion or application-level role mapping.

### Internships/applications/placements/reports

These require camelCase API serializers and bigint-to-string or numeric ID handling.

Frontend expects UUID IDs for all domain models. Supabase returns bigint IDs.

The safest initial compatibility approach is to serialize bigint IDs as strings and keep database IDs unchanged.

### Assessments

Frontend expects JSON criteria and UUID placement/student/supervisor IDs. Supabase stores evaluation fields in columns and bigint IDs.

Use existing evaluation columns in the first integration stage. JSON criteria should not be assumed.

### Notifications

Map `notification_type`, `is_read`, and `created_at`.

There is no `href` column. The API can derive a frontend route without storing it in the database.

## Risks and preservation measures

1. **User identity mismatch** - preserve bigint IDs and existing profile foreign keys.
2. **Password format mismatch** - verify existing format before authentication changes.
3. **Role mismatch** - do not widen database constraints without approval.
4. **Department/programme mismatch** - preserve text fields until a deliberate migration.
5. **Naming mismatch** - use serializers, not table renames.
6. **Accidental Django migration** - unmanaged models prevent table ownership changes.
7. **Duplicate user systems** - only one authentication source must remain.
8. **Prepared-statement issues** - transaction pooler must keep pooled prepared statements disabled.
9. **Foreign-key type mismatch** - bigint fields must not become UUID fields.
10. **Data exposure** - list/query APIs must enforce role and ownership scopes.

## Staged implementation plan

1. Replace Django domain models with unmanaged, explicit `db_table` mappings.
2. Convert custom user ID and profile relationships to bigint.
3. Add read-only schema verification for every existing table.
4. Implement login against existing users and existing password hashes.
5. Add profile serializers/adapters for existing profile tables.
6. Add read-only endpoints for internships, applications, placements, reports, evaluations, attendance, and notifications.
7. Add approved role/permission mapping.
8. Generate framework-only migrations and review SQL.
9. Integrate frontend serializers with existing bigint-backed responses.
10. Run staging read-only and approved CRUD tests.
11. Migrate only after user approval.
