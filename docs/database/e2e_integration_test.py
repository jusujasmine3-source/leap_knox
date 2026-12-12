"""
End-to-end integration test script for Digital LEAP administrator and
coordinator provisioning, student registration, and approval workflow.

Run against the isolated local PostgreSQL test database:
    $env:DIGITAL_LEAP_TEST_DATABASE_HOST = "127.0.0.1"
    $env:DIGITAL_LEAP_TEST_DATABASE_PORT = "5433"
    $env:DIGITAL_LEAP_TEST_DATABASE_NAME = "digital_leap_test"
    $env:DIGITAL_LEAP_TEST_DATABASE_USER = "leap_test_user"
    $env:DIGITAL_LEAP_TEST_DATABASE_PASSWORD = "leap_test_pass_123"
    $env:LEAP_INITIAL_ADMIN_EMAIL = "admin@leap-university.edu"
    $env:LEAP_INITIAL_ADMIN_PASSWORD = "AdminSecurePass123!"
    python manage.py shell --settings=leap_backend.test_settings < this_file.py
"""

import os
import django
from django.test import Client
from django.contrib.auth import get_user_model
from django.utils import timezone

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "leap_backend.test_settings")
django.setup()

User = get_user_model()
from apps.accounts.models import StudentProfile, CoordinatorProfile
from apps.administration.models import AccountApproval, AuditLog

client = Client(HTTP_HOST="localhost")

results = []

def check(name, condition, detail=""):
    status = "PASS" if condition else "FAIL"
    results.append((name, status, detail))
    print(f"[{status}] {name}" + (f" — {detail}" if detail else ""))

# ============================================================================
# TEST A: Administrator
# ============================================================================
print("\n=== TEST A: Administrator ===")

# Verify admin exists
admin = User.objects.filter(email="admin@leap-university.edu").first()
check("Admin user exists", admin is not None)
check("Admin has admin role", admin and admin.role == "admin")
check("Admin account is approved", admin and admin.account_status == "approved")
check("Admin is_active property", admin and admin.is_active is True)
check("Admin is_staff property", admin and admin.is_staff is True)

# Authenticate as admin
login_resp = client.post("/api/v1/auth/login/", {
    "email": "admin@leap-university.edu",
    "password": "AdminSecurePass123!",
}, content_type="application/json")
check("Admin login succeeds", login_resp.status_code == 200,
      f"status={login_resp.status_code}")

# Get CSRF token for subsequent requests
csrf_resp = client.get("/api/v1/auth/csrf/")
check("CSRF token endpoint works", csrf_resp.status_code == 200)

# List users
users_resp = client.get("/api/v1/admin/users/",
                        HTTP_X_CSRFTOKEN=csrf_resp.json().get("csrfToken", ""),
                        content_type="application/json")
check("Admin can list users", users_resp.status_code == 200,
      f"status={users_resp.status_code}, count={len(users_resp.json()) if users_resp.status_code == 200 else 'N/A'}")

# Suspend and reactivate a test user
# First create a test user to suspend
test_user = User.objects.create_user(
    email="testuser@leap-university.edu",
    password="TestPass123!",
    full_name="Test User",
    role="student",
    account_status="approved",
)
StudentProfile.objects.create(
    user=test_user,
    student_id=905000001,
    programme="Computer Science",
    department="Computer Science",
)

suspend_resp = client.post(f"/api/v1/admin/users/{test_user.id}/set-account-status/",
                           {"account_status": "suspended"},
                           content_type="application/json",
                           **{"HTTP_X_CSRFTOKEN": csrf_resp.json().get("csrfToken", "")})
check("Admin can suspend account", suspend_resp.status_code == 200,
      f"status={suspend_resp.status_code}")

# Verify suspension
test_user.refresh_from_db()
check("Account status is suspended", test_user.account_status == "suspended")
check("is_active is False when suspended", test_user.is_active is False)

# Reactivate
reactivate_resp = client.post(f"/api/v1/admin/users/{test_user.id}/set-account-status/",
                              {"account_status": "approved"},
                              content_type="application/json",
                              **{"HTTP_X_CSRFTOKEN": csrf_resp.json().get("csrfToken", "")})
check("Admin can reactivate account", reactivate_resp.status_code == 200,
      f"status={reactivate_resp.status_code}")

test_user.refresh_from_db()
check("Account status is approved after reactivation", test_user.account_status == "approved")

# Retrieve audit logs
audit_resp = client.get("/api/v1/admin/audit-logs/",
                        HTTP_X_CSRFTOKEN=csrf_resp.json().get("csrfToken", ""),
                        content_type="application/json")
check("Admin can retrieve audit logs", audit_resp.status_code == 200,
      f"status={audit_resp.status_code}")

# ============================================================================
# TEST B: Coordinator provisioning
# ============================================================================
print("\n=== TEST B: Coordinator provisioning ===")

# Create a SE coordinator
coord_se_resp = client.post("/api/v1/admin/coordinators/",
                            {
                                "email": "coord.se@leap-university.edu",
                                "password": "CoordSecurePass123!",
                                "full_name": "Samuel Conteh",
                                "department": "Software Engineering",
                            },
                            content_type="application/json",
                            **{"HTTP_X_CSRFTOKEN": csrf_resp.json().get("csrfToken", "")})
check("Admin can create SE coordinator", coord_se_resp.status_code == 201,
      f"status={coord_se_resp.status_code}")

coord_se = User.objects.filter(email="coord.se@leap-university.edu").first()
check("SE coordinator has coordinator role", coord_se and coord_se.role == "coordinator")
check("SE coordinator account is approved", coord_se and coord_se.account_status == "approved")
coord_se_profile = CoordinatorProfile.objects.filter(user=coord_se).first()
check("SE coordinator profile exists", coord_se_profile is not None)
check("SE coordinator staff_department is set", coord_se_profile and coord_se_profile.staff_department == "Software Engineering")

# Create an IT coordinator
coord_it_resp = client.post("/api/v1/admin/coordinators/",
                            {
                                "email": "coord.it@leap-university.edu",
                                "password": "CoordSecurePass123!",
                                "full_name": "IT Coordinator",
                                "department": "Information Technology",
                            },
                            content_type="application/json",
                            **{"HTTP_X_CSRFTOKEN": csrf_resp.json().get("csrfToken", "")})
check("Admin can create IT coordinator", coord_it_resp.status_code == 201,
      f"status={coord_it_resp.status_code}")

coord_it = User.objects.filter(email="coord.it@leap-university.edu").first()
check("IT coordinator has coordinator role", coord_it and coord_it.role == "coordinator")
coord_it_profile = CoordinatorProfile.objects.filter(user=coord_it).first()
check("IT coordinator staff_department is set", coord_it_profile and coord_it_profile.staff_department == "Information Technology")

# Verify coordinator IDs are unique
check("Coordinator IDs are unique",
      coord_se_profile.coordinator_id != coord_it_profile.coordinator_id)

# Verify coordinator IDs are in reserved range
check("SE coordinator ID in range",
      coord_se_profile and 905010000 <= coord_se_profile.coordinator_id <= 905019999)
check("IT coordinator ID in range",
      coord_it_profile and 905010000 <= coord_it_profile.coordinator_id <= 905019999)

# Test: Non-admin cannot create coordinator
# Logout admin, login as student, try to create coordinator
client.post("/api/v1/auth/logout/", {}, content_type="application/json")

student = User.objects.create_user(
    email="student1@leap-university.edu",
    password="StudentPass123!",
    full_name="Student One",
    role="student",
    account_status="approved",
)
StudentProfile.objects.create(
    user=student,
    student_id=905000002,
    programme="Computer Science",
    department="Computer Science",
)

student_login = client.post("/api/v1/auth/login/", {
    "email": "student1@leap-university.edu",
    "password": "StudentPass123!",
}, content_type="application/json")
check("Student login succeeds", student_login.status_code == 200)

csrf_resp2 = client.get("/api/v1/auth/csrf/")
student_coord_resp = client.post("/api/v1/admin/coordinators/",
                                 {
                                     "email": "evil@leap-university.edu",
                                     "password": "EvilPass123!",
                                     "full_name": "Evil Coordinator",
                                     "department": "Computer Science",
                                 },
                                 content_type="application/json",
                                 **{"HTTP_X_CSRFTOKEN": csrf_resp2.json().get("csrfToken", "")})
check("Student cannot create coordinator (403)", student_coord_resp.status_code == 403,
      f"status={student_coord_resp.status_code}")

# Relogin as admin
client.post("/api/v1/auth/logout/", {}, content_type="application/json")
client.post("/api/v1/auth/login/", {
    "email": "admin@leap-university.edu",
    "password": "AdminSecurePass123!",
}, content_type="application/json")
csrf_resp3 = client.get("/api/v1/auth/csrf/")

# ============================================================================
# TEST C: Student registration
# ============================================================================
print("\n=== TEST C: Student registration ===")

reg_resp = client.post("/api/v1/auth/register/",
                       {
                           "firstName": "Aminata",
                           "lastName": "Koroma",
                           "email": "aminata.se@leap-university.edu",
                           "password": "StudentSecurePass123!",
                           "studentNumber": 905000003,
                           "department": "Software Engineering",
                           "programme": "BSc Software Engineering",
                           "yearOfStudy": 4,
                           "academicLevel": "Level 4",
                       },
                       content_type="application/json")
check("Student registration succeeds", reg_resp.status_code == 201,
      f"status={reg_resp.status_code}")

student_se = User.objects.filter(email="aminata.se@leap-university.edu").first()
check("Student has student role", student_se and student_se.role == "student")
check("Student account status is pending", student_se and student_se.account_status == "pending")
check("Student is not active (not approved)", student_se and student_se.is_active is False)

# Try to login before approval
pre_approval_login = client.post("/api/v1/auth/login/", {
    "email": "aminata.se@leap-university.edu",
    "password": "StudentSecurePass123!",
}, content_type="application/json")
check("Pending student login is rejected", pre_approval_login.status_code == 403,
      f"status={pre_approval_login.status_code}")

# ============================================================================
# TEST D: Student approval
# ============================================================================
print("\n=== TEST D: Student approval ===")

# Login as SE coordinator
client.post("/api/v1/auth/logout/", {}, content_type="application/json")
coord_se_login = client.post("/api/v1/auth/login/", {
    "email": "coord.se@leap-university.edu",
    "password": "CoordSecurePass123!",
}, content_type="application/json")
check("SE coordinator login succeeds", coord_se_login.status_code == 200)

csrf_resp4 = client.get("/api/v1/auth/csrf/")

# Get pending student queue
queue_resp = client.get("/api/v1/auth/account-approvals/",
                        HTTP_X_CSRFTOKEN=csrf_resp4.json().get("csrfToken", ""),
                        content_type="application/json")
check("Coordinator can retrieve pending approval queue", queue_resp.status_code == 200,
      f"status={queue_resp.status_code}")

# Approve the SE student
approve_resp = client.post("/api/v1/auth/account-approvals/",
                           {
                               "user_id": student_se.id,
                               "decision": "approved",
                           },
                           content_type="application/json",
                           **{"HTTP_X_CSRFTOKEN": csrf_resp4.json().get("csrfToken", "")})
check("SE coordinator can approve SE student", approve_resp.status_code == 201,
      f"status={approve_resp.status_code}")

student_se.refresh_from_db()
check("Student account status is approved after approval",
      student_se.account_status == "approved")
check("Student is_active after approval", student_se.is_active is True)

# Student can now login
post_approval_login = client.post("/api/v1/auth/login/", {
    "email": "aminata.se@leap-university.edu",
    "password": "StudentSecurePass123!",
}, content_type="application/json")
check("Approved student login succeeds", post_approval_login.status_code == 200,
      f"status={post_approval_login.status_code}")

# ============================================================================
# TEST E: Department security
# ============================================================================
print("\n=== TEST E: Department-level security ===")

# Register another SE student
reg_se2 = client.post("/api/v1/auth/register/",
                      {
                          "firstName": "Ibrahim",
                          "lastName": "Bangura",
                          "email": "ibrahim.se@leap-university.edu",
                          "password": "StudentSecurePass123!",
                          "studentNumber": 905000004,
                          "department": "Software Engineering",
                          "programme": "BSc Software Engineering",
                      },
                      content_type="application/json")
check("Second SE student registration succeeds", reg_se2.status_code == 201)

student_se2 = User.objects.filter(email="ibrahim.se@leap-university.edu").first()

# Try to approve SE student using IT coordinator (should fail)
client.post("/api/v1/auth/logout/", {}, content_type="application/json")
coord_it_login = client.post("/api/v1/auth/login/", {
    "email": "coord.it@leap-university.edu",
    "password": "CoordSecurePass123!",
}, content_type="application/json")
check("IT coordinator login succeeds", coord_it_login.status_code == 200)

csrf_resp5 = client.get("/api/v1/auth/csrf/")

# IT coordinator tries to approve SE student
unauth_approve = client.post("/api/v1/auth/account-approvals/",
                             {
                                 "user_id": student_se2.id,
                                 "decision": "approved",
                             },
                             content_type="application/json",
                             **{"HTTP_X_CSRFTOKEN": csrf_resp5.json().get("csrfToken", "")})
check("IT coordinator cannot approve SE student (403)", unauth_approve.status_code == 403,
      f"status={unauth_approve.status_code}")

# Verify student is still pending
student_se2.refresh_from_db()
check("SE student still pending after unauthorized attempt",
      student_se2.account_status == "pending")

# Relogin as SE coordinator and approve
client.post("/api/v1/auth/logout/", {}, content_type="application/json")
client.post("/api/v1/auth/login/", {
    "email": "coord.se@leap-university.edu",
    "password": "CoordSecurePass123!",
}, content_type="application/json")
csrf_resp6 = client.get("/api/v1/auth/csrf/")

approve_se2 = client.post("/api/v1/auth/account-approvals/",
                          {
                              "user_id": student_se2.id,
                              "decision": "approved",
                          },
                          content_type="application/json",
                          **{"HTTP_X_CSRFTOKEN": csrf_resp6.json().get("csrfToken", "")})
check("SE coordinator can approve SE student", approve_se2.status_code == 201,
      f"status={approve_se2.status_code}")

# ============================================================================
# TEST F: Audit logs
# ============================================================================
print("\n=== TEST F: Audit logs ===")

client.post("/api/v1/auth/logout/", {}, content_type="application/json")
client.post("/api/v1/auth/login/", {
    "email": "admin@leap-university.edu",
    "password": "AdminSecurePass123!",
}, content_type="application/json")
csrf_resp7 = client.get("/api/v1/auth/csrf/")

audit_final = client.get("/api/v1/admin/audit-logs/",
                         HTTP_X_CSRFTOKEN=csrf_resp7.json().get("csrfToken", ""),
                         content_type="application/json")
check("Admin can retrieve audit logs", audit_final.status_code == 200,
      f"status={audit_final.status_code}")

audit_actions = [entry["action"] for entry in audit_final.json()]
check("Audit log contains admin_provisioned", "admin_provisioned" in audit_actions)
check("Audit log contains coordinator_provisioned", "coordinator_provisioned" in audit_actions)
check("Audit log contains account_approved", "account_approved" in audit_actions)
check("Audit log contains account_status_changed", "account_status_changed" in audit_actions)

# ============================================================================
# SUMMARY
# ============================================================================
print("\n" + "=" * 60)
print("TEST SUMMARY")
print("=" * 60)
passed = sum(1 for _, s, _ in results if s == "PASS")
failed = sum(1 for _, s, _ in results if s == "FAIL")
total = len(results)
print(f"Total: {total}, Passed: {passed}, Failed: {failed}")

for name, status, detail in results:
    if status == "FAIL":
        print(f"  [FAIL] {name}: {detail}")

if failed > 0:
    print("\nSOME TESTS FAILED")
    raise SystemExit(1)
else:
    print("\nALL TESTS PASSED")
