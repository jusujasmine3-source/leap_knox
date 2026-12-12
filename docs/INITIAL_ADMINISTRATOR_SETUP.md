# Initial Administrator Setup Guide

**Purpose:** Provision the first LEAP Administrator account that bootstraps the entire system. Without an administrator, no coordinators can be created, and no student accounts can be approved.

---

## 1. Required Environment Variables

The provisioning command reads credentials from these environment variables:

| Variable | Description | Example |
|---|---|---|
| `LEAP_INITIAL_ADMIN_EMAIL` | Administrator email address | `admin@leap-university.edu` |
| `LEAP_INITIAL_ADMIN_PASSWORD` | Administrator password (must pass Django password validators) | `<strong-random-password>` |

**These variables must never be committed to version control.** Set them in your shell session or in the gitignored `backend/.env` file.

## 2. Secure Password Generation

Generate a strong password using Python's `secrets` module (never use a human-chosen password):

```powershell
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

**Requirements enforced by the command:**
- Minimum length (Django `AUTH_PASSWORD_VALIDATORS` policy)
- Not entirely numeric
- Not similar to the email address
- Not a common password

If the password fails validation, the command prints the specific reason and exits without creating any account.

## 3. Local Provisioning Instructions

For the isolated local test database (Docker PostgreSQL on port 5433):

```powershell
# 1. Start the local PostgreSQL container (if not running)
docker start leap-test-postgres

# 2. Set test database environment variables
$env:DIGITAL_LEAP_TEST_DATABASE_HOST = "127.0.0.1"
$env:DIGITAL_LEAP_TEST_DATABASE_PORT = "5433"
$env:DIGITAL_LEAP_TEST_DATABASE_NAME = "digital_leap_test"
$env:DIGITAL_LEAP_TEST_DATABASE_USER = "leap_test_user"
$env:DIGITAL_LEAP_TEST_DATABASE_PASSWORD = "leap_test_pass_123"

# 3. Set administrator credentials
$env:LEAP_INITIAL_ADMIN_EMAIL = "admin@leap-university.edu"
$env:LEAP_INITIAL_ADMIN_PASSWORD = "<generated-password>"

# 4. Run the provisioning command
cd backend
python manage.py provision_initial_admin --settings=leap_backend.test_settings
```

**Expected output:**
```
Initial LEAP administrator provisioned: id=1, email=admin@leap-university.edu
Store the administrator credentials securely. Do not commit them to version control.
```

## 4. Production Provisioning Instructions

**Prerequisites (must be complete before provisioning):**
- [ ] Database-owner approval for `users_role_check` constraint migration
- [ ] Migration applied and verified (see `docs/database/PRODUCTION_DATABASE_MIGRATION_GUIDE.md`)
- [ ] Production backup verified current (see `docs/DISASTER_RECOVERY_AND_BACKUP_PLAN.md`)
- [ ] Production environment variables configured (see `docs/FINAL_PRODUCTION_DEPLOYMENT_GUIDE.md`)

**Steps:**

```powershell
# 1. Configure production environment (outside version control)
$env:DJANGO_SETTINGS_MODULE = "leap_backend.supabase_settings"
$env:LEAP_INITIAL_ADMIN_EMAIL = "admin@leap-university.edu"
$env:LEAP_INITIAL_ADMIN_PASSWORD = "<generated-password>"

# 2. Verify the database host guard passes (DJANGO_ALLOW_REMOTE_DATABASE=true must be set)
# 3. Run the provisioning command
cd backend
python manage.py provision_initial_admin
```

**Do NOT run this command against production without explicit authorization.**

## 5. Authentication Verification

After provisioning, verify the administrator can authenticate:

```powershell
# Using the API login endpoint
$body = @{
    email = "admin@leap-university.edu"
    password = "<generated-password>"
} | ConvertTo-Json

Invoke-RestMethod -Uri "https://<backend-url>/api/v1/auth/login/" `
    -Method POST -Body $body -ContentType "application/json"
```

**Expected:** HTTP 200 with `{"user": {...}, "expiresAt": "..."}` and `leap_access` / `leap_refresh` cookies set.

## 6. Recovery Procedure

### If the command fails because an administrator already exists

The command refuses to run if an admin already exists (duplicate protection). To recover:

- **If the existing admin credentials are known:** Log in normally; no recovery needed.
- **If the existing admin credentials are lost:** Use the `--force` flag to create a second administrator, then deactivate the old account through the admin portal:

```powershell
python manage.py provision_initial_admin --force --email "<new-admin-email>" --password "<new-password>"
```

- **If the database constraint rejects the insert:** The `users_role_check` constraint has not been expanded. Apply the approved migration first (see `docs/database/PRODUCTION_DATABASE_MIGRATION_GUIDE.md`).

### If the command fails with a password validation error

Generate a stronger password and retry. The command validates before creating any account, so no partial state exists.

## 7. Credential Rotation

After initial provisioning:

1. Log in as the administrator
2. Change the password via the standard password change flow (if available) or password reset
3. Remove `LEAP_INITIAL_ADMIN_PASSWORD` from the environment / `.env` file
4. Store the credentials in a secure password manager

**The `LEAP_INITIAL_ADMIN_*` variables should only exist during initial provisioning.** Remove them from the environment after setup completes.

---

## Security Properties of the Command

| Property | Implementation |
|---|---|
| Credentials from environment only | `os.getenv("LEAP_INITIAL_ADMIN_EMAIL")` — never hardcoded |
| Password validation | Django `validate_password` with a temporary `User` instance for similarity checks |
| Duplicate protection | `User.objects.filter(role="admin").exists()` guard |
| Correct role | `role="admin"` |
| Correct status | `account_status="approved"` |
| Audit log | `AuditLog` entry with `action="admin_provisioned"` |
| No public registration | Management command only; no API endpoint creates admins |
| No credential exposure | Password never printed to terminal |
| Atomic creation | `transaction.atomic()` wraps user + audit log creation |
