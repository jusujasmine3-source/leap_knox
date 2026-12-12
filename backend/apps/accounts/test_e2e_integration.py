"""
End-to-end integration tests for Digital LEAP administrator and coordinator
provisioning, student registration, and approval workflow.

These tests run against an isolated local PostgreSQL database (not production Supabase).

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
    python manage.py test apps.accounts.test_e2e_integration --settings=leap_backend.test_settings
"""

import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "leap_backend.test_settings")
django.setup()

from django.test import TestCase, Client
from django.contrib.auth import get_user_model
from apps.accounts.models import StudentProfile, CoordinatorProfile, User
from apps.administration.models import AccountApproval, AuditLog

User = get_user_model()


class E2EIntegrationTests(TestCase):
    """Full end-to-end workflow tests against local PostgreSQL."""

    def setUp(self):
        self.client = Client(HTTP_HOST="localhost")
        # Get CSRF token
        csrf_resp = self.client.get("/api/v1/auth/csrf/")
        self.csrf_token = csrf_resp.json().get("csrfToken", "")

        # Provision initial admin via management command logic (direct DB insert
        # since we can't call the command from within a test easily, and the
        # admin should already exist from manual provisioning)
        self.admin_email = os.getenv("LEAP_INITIAL_ADMIN_EMAIL", "admin@leap-university.edu")
        self.admin_password = os.getenv("LEAP_INITIAL_ADMIN_PASSWORD", "AdminSecurePass123!")

        self.admin = User.objects.filter(email=self.admin_email).first()
        if self.admin is None:
            self.admin = User.objects.create_user(
                email=self.admin_email,
                password=self.admin_password,
                full_name="LEAP Administrator",
                role="admin",
                account_status="approved",
            )
            from apps.accounts.services import touch_user_updated_at, write_audit_log
            touch_user_updated_at(self.admin)
            self.admin.save(update_fields=("updated_at",))
            write_audit_log(
                user=self.admin,
                action="admin_provisioned",
                table_name="users",
                record_id=self.admin.pk,
                description="Initial LEAP administrator account provisioned.",
            )

    def _csrf_headers(self):
        resp = self.client.get("/api/v1/auth/csrf/")
        token = resp.json().get("csrfToken", "")
        return {"HTTP_X_CSRFTOKEN": token}

    # ------------------------------------------------------------------
    # TEST A: Administrator
    # ------------------------------------------------------------------
    def test_a_admin_provisioning(self):
        """Verify administrator provisioning and authentication."""
        # Admin exists with correct role and status
        self.assertIsNotNone(self.admin)
        self.assertEqual(self.admin.role, "admin")
        self.assertEqual(self.admin.account_status, "approved")
        self.assertTrue(self.admin.is_active)
        self.assertTrue(self.admin.is_staff)

        # Admin can login
        resp = self.client.post("/api/v1/auth/login/", {
            "email": self.admin_email,
            "password": self.admin_password,
        }, content_type="application/json")
        self.assertEqual(resp.status_code, 200)

        # Admin can list users
        resp = self.client.get("/api/v1/admin/users/", **self._csrf_headers())
        self.assertEqual(resp.status_code, 200)

        # Admin can retrieve audit logs
        resp = self.client.get("/api/v1/admin/audit-logs/", **self._csrf_headers())
        self.assertEqual(resp.status_code, 200)

        # Audit log contains admin_provisioned
        audit_entries = resp.json()
        actions = [e["action"] for e in audit_entries]
        self.assertIn("admin_provisioned", actions)

    def test_a_admin_suspend_reactivate(self):
        """Verify administrator can suspend and reactivate accounts."""
        # Admin login
        self.client.post("/api/v1/auth/login/", {
            "email": self.admin_email,
            "password": self.admin_password,
        }, content_type="application/json")

        # Create a test student to suspend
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

        # Suspend
        resp = self.client.post(
            f"/api/v1/admin/users/{test_user.id}/set-account-status/",
            {"account_status": "suspended"},
            content_type="application/json",
            **self._csrf_headers(),
        )
        self.assertEqual(resp.status_code, 200)
        test_user.refresh_from_db()
        self.assertEqual(test_user.account_status, "suspended")
        self.assertFalse(test_user.is_active)

        # Reactivate
        resp = self.client.post(
            f"/api/v1/admin/users/{test_user.id}/set-account-status/",
            {"account_status": "approved"},
            content_type="application/json",
            **self._csrf_headers(),
        )
        self.assertEqual(resp.status_code, 200)
        test_user.refresh_from_db()
        self.assertEqual(test_user.account_status, "approved")
        self.assertTrue(test_user.is_active)

    # ------------------------------------------------------------------
    # TEST B: Coordinator provisioning
    # ------------------------------------------------------------------
    def test_b_coordinator_provisioning(self):
        """Verify administrator can create departmental coordinators."""
        # Admin login
        self.client.post("/api/v1/auth/login/", {
            "email": self.admin_email,
            "password": self.admin_password,
        }, content_type="application/json")

        # Create SE coordinator
        resp = self.client.post("/api/v1/admin/coordinators/",
                                {
                                    "email": "coord.se@leap-university.edu",
                                    "password": "CoordSecurePass123!",
                                    "full_name": "Samuel Conteh",
                                    "department": "Software Engineering",
                                },
                                content_type="application/json",
                                **self._csrf_headers())
        self.assertEqual(resp.status_code, 201)

        coord_se = User.objects.get(email="coord.se@leap-university.edu")
        self.assertEqual(coord_se.role, "coordinator")
        self.assertEqual(coord_se.account_status, "approved")
        self.assertTrue(coord_se.is_active)

        coord_se_profile = CoordinatorProfile.objects.get(user=coord_se)
        self.assertEqual(coord_se_profile.staff_department, "Software Engineering")
        self.assertTrue(905010000 <= coord_se_profile.coordinator_id <= 905019999)

        # Create IT coordinator
        resp = self.client.post("/api/v1/admin/coordinators/",
                                {
                                    "email": "coord.it@leap-university.edu",
                                    "password": "CoordSecurePass123!",
                                    "full_name": "IT Coordinator",
                                    "department": "Information Technology",
                                },
                                content_type="application/json",
                                **self._csrf_headers())
        self.assertEqual(resp.status_code, 201)

        coord_it = User.objects.get(email="coord.it@leap-university.edu")
        coord_it_profile = CoordinatorProfile.objects.get(user=coord_it)
        self.assertEqual(coord_it_profile.staff_department, "Information Technology")

        # Coordinator IDs must be unique
        self.assertNotEqual(coord_se_profile.coordinator_id, coord_it_profile.coordinator_id)

    def test_b_student_cannot_provision_coordinator(self):
        """Verify students cannot create coordinators."""
        # Create and login as student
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

        self.client.post("/api/v1/auth/login/", {
            "email": "student1@leap-university.edu",
            "password": "StudentPass123!",
        }, content_type="application/json")

        resp = self.client.post("/api/v1/admin/coordinators/",
                                {
                                    "email": "evil@leap-university.edu",
                                    "password": "EvilPass123!",
                                    "full_name": "Evil Coordinator",
                                    "department": "Computer Science",
                                },
                                content_type="application/json",
                                **self._csrf_headers())
        self.assertEqual(resp.status_code, 403)

    # ------------------------------------------------------------------
    # TEST C: Student registration
    # ------------------------------------------------------------------
    def test_c_student_registration(self):
        """Verify student registration creates pending account."""
        resp = self.client.post("/api/v1/auth/register/",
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
        self.assertEqual(resp.status_code, 201)

        student = User.objects.get(email="aminata.se@leap-university.edu")
        self.assertEqual(student.role, "student")
        self.assertEqual(student.account_status, "pending")
        self.assertFalse(student.is_active)

    def test_c_pending_student_login_rejected(self):
        """Verify pending students cannot login."""
        # Register a student
        self.client.post("/api/v1/auth/register/",
                         {
                             "firstName": "Pending",
                             "lastName": "Student",
                             "email": "pending.se@leap-university.edu",
                             "password": "StudentSecurePass123!",
                             "studentNumber": 905000012,
                             "department": "Software Engineering",
                         },
                         content_type="application/json")

        # Try to login before approval
        resp = self.client.post("/api/v1/auth/login/", {
            "email": "pending.se@leap-university.edu",
            "password": "StudentSecurePass123!",
        }, content_type="application/json")
        self.assertEqual(resp.status_code, 403)

    # ------------------------------------------------------------------
    # TEST D: Student approval
    # ------------------------------------------------------------------
    def test_d_coordinator_approves_student(self):
        """Verify coordinator can approve students in their department."""
        # Register an SE student
        self.client.post("/api/v1/auth/register/",
                         {
                             "firstName": "Aminata",
                             "lastName": "Koroma",
                             "email": "aminata.approve@leap-university.edu",
                             "password": "StudentSecurePass123!",
                             "studentNumber": 905000013,
                             "department": "Software Engineering",
                         },
                         content_type="application/json")

        student = User.objects.get(email="aminata.approve@leap-university.edu")
        self.assertEqual(student.account_status, "pending")

        # Login as SE coordinator
        self.client.post("/api/v1/auth/login/", {
            "email": "coord.se@leap-university.edu",
            "password": "CoordSecurePass123!",
        }, content_type="application/json")

        # Get pending queue
        resp = self.client.get("/api/v1/account-approvals/", **self._csrf_headers())
        self.assertEqual(resp.status_code, 200)

        # Approve the student
        resp = self.client.post("/api/v1/account-approvals/",
                                {
                                    "user_id": student.id,
                                    "decision": "approved",
                                },
                                content_type="application/json",
                                **self._csrf_headers())
        self.assertEqual(resp.status_code, 201)

        student.refresh_from_db()
        self.assertEqual(student.account_status, "approved")
        self.assertTrue(student.is_active)

        # Approved student can login
        resp = self.client.post("/api/v1/auth/login/", {
            "email": "aminata.approve@leap-university.edu",
            "password": "StudentSecurePass123!",
        }, content_type="application/json")
        self.assertEqual(resp.status_code, 200)

    def test_d_coordinator_can_reject_student(self):
        """Verify coordinator can reject students in their department."""
        # Register an SE student
        self.client.post("/api/v1/auth/register/",
                         {
                             "firstName": "Rejected",
                             "lastName": "Student",
                             "email": "rejected.se@leap-university.edu",
                             "password": "StudentSecurePass123!",
                             "studentNumber": 905000014,
                             "department": "Software Engineering",
                         },
                         content_type="application/json")

        student = User.objects.get(email="rejected.se@leap-university.edu")

        # Login as SE coordinator
        self.client.post("/api/v1/auth/login/", {
            "email": "coord.se@leap-university.edu",
            "password": "CoordSecurePass123!",
        }, content_type="application/json")

        # Reject the student
        resp = self.client.post("/api/v1/account-approvals/",
                                {
                                    "user_id": student.id,
                                    "decision": "rejected",
                                },
                                content_type="application/json",
                                **self._csrf_headers())
        self.assertEqual(resp.status_code, 201)

        student.refresh_from_db()
        self.assertEqual(student.account_status, "rejected")
        self.assertFalse(student.is_active)

    # ------------------------------------------------------------------
    # TEST E: Department-level security
    # ------------------------------------------------------------------
    def test_e_it_coordinator_cannot_approve_se_student(self):
        """Verify IT coordinator cannot approve SE students."""
        # Register an SE student
        self.client.post("/api/v1/auth/register/",
                         {
                             "firstName": "Cross",
                             "lastName": "Dept",
                             "email": "crossdept.se@leap-university.edu",
                             "password": "StudentSecurePass123!",
                             "studentNumber": 905000015,
                             "department": "Software Engineering",
                         },
                         content_type="application/json")

        student = User.objects.get(email="crossdept.se@leap-university.edu")

        # Login as IT coordinator
        self.client.post("/api/v1/auth/login/", {
            "email": "coord.it@leap-university.edu",
            "password": "CoordSecurePass123!",
        }, content_type="application/json")

        # IT coordinator tries to approve SE student
        resp = self.client.post("/api/v1/account-approvals/",
                                {
                                    "user_id": student.id,
                                    "decision": "approved",
                                },
                                content_type="application/json",
                                **self._csrf_headers())
        self.assertEqual(resp.status_code, 403)

        # Student still pending
        student.refresh_from_db()
        self.assertEqual(student.account_status, "pending")

    def test_e_se_coordinator_can_approve_se_student(self):
        """Verify SE coordinator can approve SE students."""
        # Register an SE student
        self.client.post("/api/v1/auth/register/",
                         {
                             "firstName": "Same",
                             "lastName": "Dept",
                             "email": "samedept.se@leap-university.edu",
                             "password": "StudentSecurePass123!",
                             "studentNumber": 905000016,
                             "department": "Software Engineering",
                         },
                         content_type="application/json")

        student = User.objects.get(email="samedept.se@leap-university.edu")

        # Login as SE coordinator
        self.client.post("/api/v1/auth/login/", {
            "email": "coord.se@leap-university.edu",
            "password": "CoordSecurePass123!",
        }, content_type="application/json")

        resp = self.client.post("/api/v1/account-approvals/",
                                {
                                    "user_id": student.id,
                                    "decision": "approved",
                                },
                                content_type="application/json",
                                **self._csrf_headers())
        self.assertEqual(resp.status_code, 201)

        student.refresh_from_db()
        self.assertEqual(student.account_status, "approved")

    # ------------------------------------------------------------------
    # TEST F: Audit logs
    # ------------------------------------------------------------------
    def test_f_audit_logs_record_actions(self):
        """Verify audit logs record key administrative actions."""
        # Admin login
        self.client.post("/api/v1/auth/login/", {
            "email": self.admin_email,
            "password": self.admin_password,
        }, content_type="application/json")

        # Retrieve audit logs
        resp = self.client.get("/api/v1/admin/audit-logs/", **self._csrf_headers())
        self.assertEqual(resp.status_code, 200)

        actions = [e["action"] for e in resp.json()]

        self.assertIn("admin_provisioned", actions)
        self.assertIn("coordinator_provisioned", actions)
        self.assertIn("account_approved", actions)
        self.assertIn("account_rejected", actions)
        self.assertIn("account_status_changed", actions)
