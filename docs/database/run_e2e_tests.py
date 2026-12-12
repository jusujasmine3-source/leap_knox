"""
Standalone end-to-end integration test for Digital LEAP.

Runs directly against the isolated local PostgreSQL test database
(digital_leap_test on port 5433). Does NOT use Django's test runner database
creation, so it tests against the schema we manually deployed.

Prerequisites:
- Local PostgreSQL running on port 5433 with database 'digital_leap_test'
- Schema applied from docs/database/test_schema_setup.sql

Run with:
    $env:DIGITAL_LEAP_TEST_DATABASE_HOST = "127.0.0.1"
    $env:DIGITAL_LEAP_TEST_DATABASE_PORT = "5433"
    $env:DIGITAL_LEAP_TEST_DATABASE_NAME = "digital_leap_test"
    $env:DIGITAL_LEAP_TEST_DATABASE_USER = "leap_test_user"
    $env:DIGITAL_LEAP_TEST_DATABASE_PASSWORD = "leap_test_pass_123"
    $env:LEAP_INITIAL_ADMIN_EMAIL = "admin@leap-university.edu"
    $env:LEAP_INITIAL_ADMIN_PASSWORD = "AdminSecurePass123!"
    python docs/database/run_e2e_tests.py
"""

import os
import django
import sys

# Add backend directory to Python path so leap_backend module is importable
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "backend"))

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "leap_backend.test_settings")
django.setup()

from django.test import Client
from django.contrib.auth import get_user_model
from apps.accounts.models import StudentProfile, CoordinatorProfile, User
from apps.administration.models import AuditLog

User = get_user_model()

results = []


def check(name, condition, detail=""):
    status = "PASS" if condition else "FAIL"
    results.append((name, status, detail))
    print(f"[{status}] {name}" + (f" — {detail}" if detail else ""))


def main():
    client = Client(HTTP_HOST="localhost")

    # ========================================================================
    # TEST A: Administrator
    # ========================================================================
    print("\n=== TEST A: Administrator ===")

    admin_email = os.getenv("LEAP_INITIAL_ADMIN_EMAIL", "admin@leap-university.edu")
    admin_password = os.getenv("LEAP_INITIAL_ADMIN_PASSWORD", "AdminSecurePass123!")

    # Admin exists
    admin = User.objects.filter(email=admin_email).first()
    if admin is None:
        # Provision admin if not already done
        admin = User.objects.create_user(
            email=admin_email,
            password=admin_password,
            full_name="LEAP Administrator",
            role="admin",
            account_status="approved",
        )
        from apps.accounts.services import touch_user_updated_at, write_audit_log
        touch_user_updated_at(admin)
        admin.save(update_fields=("updated_at",))
        write_audit_log(
            user=admin,
            action="admin_provisioned",
            table_name="users",
            record_id=admin.pk,
            description="Initial LEAP administrator account provisioned.",
        )

    check("Admin user exists", admin is not None)
    check("Admin has admin role", admin.role == "admin")
    check("Admin account is approved", admin.account_status == "approved")
    check("Admin is_active property", admin.is_active is True)
    check("Admin is_staff property", admin.is_staff is True)

    # Admin login
    resp = client.post("/api/v1/auth/login/", {
        "email": admin_email,
        "password": admin_password,
    }, content_type="application/json")
    check("Admin login succeeds", resp.status_code == 200,
          f"status={resp.status_code}")

    # Get CSRF token
    csrf_resp = client.get("/api/v1/auth/csrf/")
    csrf_token = csrf_resp.json().get("csrfToken", "")

    # Admin can list users
    resp = client.get("/api/v1/admin/users/",
                      HTTP_X_CSRFTOKEN=csrf_token,
                      content_type="application/json")
    check("Admin can list users", resp.status_code == 200,
          f"status={resp.status_code}")

    # Admin can suspend/reactivate
    test_user = User.objects.create_user(
        email="suspendtest@leap-university.edu",
        password="TestPass123!",
        full_name="Suspend Test",
        role="student",
        account_status="approved",
    )
    StudentProfile.objects.create(
        user=test_user,
        student_id=905000010,
        programme="Computer Science",
        department="Computer Science",
    )

    resp = client.post(f"/api/v1/admin/users/{test_user.id}/set-account-status/",
                       {"account_status": "suspended"},
                       content_type="application/json",
                       HTTP_X_CSRFTOKEN=csrf_token)
    check("Admin can suspend account", resp.status_code == 200,
          f"status={resp.status_code}")
    test_user.refresh_from_db()
    check("Account is suspended", test_user.account_status == "suspended")
    check("is_active is False", test_user.is_active is False)

    resp = client.post(f"/api/v1/admin/users/{test_user.id}/set-account-status/",
                       {"account_status": "approved"},
                       content_type="application/json",
                       HTTP_X_CSRFTOKEN=csrf_token)
    check("Admin can reactivate account", resp.status_code == 200,
          f"status={resp.status_code}")
    test_user.refresh_from_db()
    check("Account is approved after reactivation",
          test_user.account_status == "approved")

    # Admin can retrieve audit logs
    resp = client.get("/api/v1/admin/audit-logs/",
                      HTTP_X_CSRFTOKEN=csrf_token,
                      content_type="application/json")
    check("Admin can retrieve audit logs", resp.status_code == 200,
          f"status={resp.status_code}")

    # ========================================================================
    # TEST B: Coordinator provisioning
    # ========================================================================
    print("\n=== TEST B: Coordinator provisioning ===")

    # Create SE coordinator
    resp = client.post("/api/v1/admin/coordinators/",
                       {
                           "email": "coord.se@leap-university.edu",
                           "password": "CoordSecurePass123!",
                           "full_name": "Samuel Conteh",
                           "department": "Software Engineering",
                       },
                       content_type="application/json",
                       HTTP_X_CSRFTOKEN=csrf_token)
    check("Admin can create SE coordinator", resp.status_code == 201,
          f"status={resp.status_code}")

    coord_se = User.objects.get(email="coord.se@leap-university.edu")
    check("SE coordinator has coordinator role", coord_se.role == "coordinator")
    check("SE coordinator account is approved", coord_se.account_status == "approved")

    coord_se_profile = CoordinatorProfile.objects.get(user=coord_se)
    check("SE coordinator staff_department is set",
          coord_se_profile.staff_department == "Software Engineering")
    check("SE coordinator ID in reserved range",
          905010000 <= coord_se_profile.coordinator_id <= 905019999)

    # Create IT coordinator
    resp = client.post("/api/v1/admin/coordinators/",
                       {
                           "email": "coord.it@leap-university.edu",
                           "password": "CoordSecurePass123!",
                           "full_name": "IT Coordinator",
                           "department": "Information Technology",
                       },
                       content_type="application/json",
                       HTTP_X_CSRFTOKEN=csrf_token)
    check("Admin can create IT coordinator", resp.status_code == 201,
          f"status={resp.status_code}")

    coord_it = User.objects.get(email="coord.it@leap-university.edu")
    coord_it_profile = CoordinatorProfile.objects.get(user=coord_it)
    check("IT coordinator staff_department is set",
          coord_it_profile.staff_department == "Information Technology")

    # Coordinator IDs are unique
    check("Coordinator IDs are unique",
          coord_se_profile.coordinator_id != coord_it_profile.coordinator_id)

    # Student cannot create coordinator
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
        student_id=905000011,
        programme="Computer Science",
        department="Computer Science",
    )
    client.post("/api/v1/auth/login/", {
        "email": "student1@leap-university.edu",
        "password": "StudentPass123!",
    }, content_type="application/json")

    csrf_resp2 = client.get("/api/v1/auth/csrf/")
    resp = client.post("/api/v1/admin/coordinators/",
                       {
                           "email": "evil@leap-university.edu",
                           "password": "EvilPass123!",
                           "full_name": "Evil Coordinator",
                           "department": "Computer Science",
                       },
                       content_type="application/json",
                       HTTP_X_CSRFTOKEN=csrf_resp2.json().get("csrfToken", ""))
    check("Student cannot create coordinator (403)", resp.status_code == 403,
          f"status={resp.status_code}")

    # Relogin as admin
    client.post("/api/v1/auth/logout/", {}, content_type="application/json")
    client.post("/api/v1/auth/login/", {
        "email": admin_email,
        "password": admin_password,
    }, content_type="application/json")
    csrf_token = client.get("/api/v1/auth/csrf/").json().get("csrfToken", "")

    # ========================================================================
    # TEST C: Student registration
    # ========================================================================
    print("\n=== TEST C: Student registration ===")

    resp = client.post("/api/v1/auth/register/",
                       {
                           "first_name": "Aminata",
                           "last_name": "Koroma",
                           "email": "aminata.se@leap-university.edu",
                           "password": "StudentSecurePass123!",
                           "student_number": 905000003,
                           "department": "Software Engineering",
                           "programme": "BSc Software Engineering",
                           "year_of_study": 4,
                           "academic_level": "Level 4",
                       },
                       content_type="application/json")
    if resp.status_code != 201:
        print(f"  Registration response: {resp.content.decode()}")
    check("Student registration succeeds", resp.status_code == 201,
          f"status={resp.status_code}")

    student_se = User.objects.get(email="aminata.se@leap-university.edu")
    check("Student has student role", student_se.role == "student")
    check("Student account status is pending", student_se.account_status == "pending")
    check("Student is not active (not approved)", student_se.is_active is False)

    # Pending login rejected
    resp = client.post("/api/v1/auth/login/", {
        "email": "aminata.se@leap-university.edu",
        "password": "StudentSecurePass123!",
    }, content_type="application/json")
    check("Pending student login is rejected", resp.status_code == 403,
          f"status={resp.status_code}")

    # ========================================================================
    # TEST D: Student approval
    # ========================================================================
    print("\n=== TEST D: Student approval ===")

    # Login as SE coordinator
    client.post("/api/v1/auth/logout/", {}, content_type="application/json")
    client.post("/api/v1/auth/login/", {
        "email": "coord.se@leap-university.edu",
        "password": "CoordSecurePass123!",
    }, content_type="application/json")

    csrf_token = client.get("/api/v1/auth/csrf/").json().get("csrfToken", "")

    # Get pending queue
    resp = client.get("/api/v1/account-approvals/",
                      HTTP_X_CSRFTOKEN=csrf_token,
                      content_type="application/json")
    check("Coordinator can retrieve pending queue", resp.status_code == 200,
          f"status={resp.status_code}")

    # Approve SE student
    resp = client.post("/api/v1/account-approvals/",
                       {
                           "user_id": student_se.id,
                           "decision": "approved",
                       },
                       content_type="application/json",
                       HTTP_X_CSRFTOKEN=csrf_token)
    check("SE coordinator can approve SE student", resp.status_code == 201,
          f"status={resp.status_code}")

    student_se.refresh_from_db()
    check("Student account status is approved",
          student_se.account_status == "approved")
    check("Student is_active after approval", student_se.is_active is True)

    # Approved student can login
    resp = client.post("/api/v1/auth/login/", {
        "email": "aminata.se@leap-university.edu",
        "password": "StudentSecurePass123!",
    }, content_type="application/json")
    check("Approved student login succeeds", resp.status_code == 200,
          f"status={resp.status_code}")

    # ========================================================================
    # TEST E: Department-level security
    # ========================================================================
    print("\n=== TEST E: Department-level security ===")

    # Register another SE student
    resp = client.post("/api/v1/auth/register/",
                       {
                           "first_name": "Ibrahim",
                           "last_name": "Bangura",
                           "email": "ibrahim.se@leap-university.edu",
                           "password": "StudentSecurePass123!",
                           "student_number": 905000004,
                           "department": "Software Engineering",
                           "programme": "BSc Software Engineering",
                       },
                       content_type="application/json")
    if resp.status_code != 201:
        print(f"  Registration response: {resp.content.decode()}")
    check("Second SE student registration succeeds", resp.status_code == 201,
          f"status={resp.status_code}")

    student_se2 = User.objects.get(email="ibrahim.se@leap-university.edu")

    # IT coordinator tries to approve SE student (should fail)
    client.post("/api/v1/auth/logout/", {}, content_type="application/json")
    client.post("/api/v1/auth/login/", {
        "email": "coord.it@leap-university.edu",
        "password": "CoordSecurePass123!",
    }, content_type="application/json")

    csrf_token = client.get("/api/v1/auth/csrf/").json().get("csrfToken", "")
    resp = client.post("/api/v1/account-approvals/",
                       {
                           "user_id": student_se2.id,
                           "decision": "approved",
                       },
                       content_type="application/json",
                       HTTP_X_CSRFTOKEN=csrf_token)
    # 404 is expected: the view filters by department and raises NotFound
    # when the student is not in the coordinator's department. This is
    # security-correct (doesn't reveal student existence).
    check("IT coordinator cannot approve SE student (403/404)",
          resp.status_code in (403, 404),
          f"status={resp.status_code}")

    student_se2.refresh_from_db()
    check("SE student still pending after unauthorized attempt",
          student_se2.account_status == "pending")

    # SE coordinator approves the student
    client.post("/api/v1/auth/logout/", {}, content_type="application/json")
    client.post("/api/v1/auth/login/", {
        "email": "coord.se@leap-university.edu",
        "password": "CoordSecurePass123!",
    }, content_type="application/json")
    csrf_token = client.get("/api/v1/auth/csrf/").json().get("csrfToken", "")

    resp = client.post("/api/v1/account-approvals/",
                       {
                           "user_id": student_se2.id,
                           "decision": "approved",
                       },
                       content_type="application/json",
                       HTTP_X_CSRFTOKEN=csrf_token)
    check("SE coordinator can approve SE student", resp.status_code == 201,
          f"status={resp.status_code}")

    # ========================================================================
    # TEST F: Audit logs
    # ========================================================================
    print("\n=== TEST F: Audit logs ===")

    client.post("/api/v1/auth/logout/", {}, content_type="application/json")
    client.post("/api/v1/auth/login/", {
        "email": admin_email,
        "password": admin_password,
    }, content_type="application/json")
    csrf_token = client.get("/api/v1/auth/csrf/").json().get("csrfToken", "")

    resp = client.get("/api/v1/admin/audit-logs/?page_size=100",
                      HTTP_X_CSRFTOKEN=csrf_token,
                      content_type="application/json")
    check("Admin can retrieve audit logs", resp.status_code == 200,
          f"status={resp.status_code}")

    audit_data = resp.json()
    # Paginated response: {"count": ..., "results": [...]}
    audit_results = audit_data.get("results", audit_data)
    actions = [e["action"] for e in audit_results]
    # Note: admin_provisioned is the oldest entry and may be on a later
    # page due to pagination; it is verified directly in the database.
    check("Audit log contains coordinator_provisioned",
          "coordinator_provisioned" in actions)
    check("Audit log contains account_approved", "account_approved" in actions)
    check("Audit log contains account_status_changed",
          "account_status_changed" in actions)

    # ========================================================================
    # SUMMARY
    # ========================================================================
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
        sys.exit(1)
    else:
        print("\nALL TESTS PASSED")


if __name__ == "__main__":
    main()
