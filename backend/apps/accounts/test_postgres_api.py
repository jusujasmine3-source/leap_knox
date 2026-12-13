from datetime import date

from django.db import IntegrityError, connection, transaction
from django.test import TestCase
from rest_framework.test import APIClient

from apps.accounts.models import (
    CoordinatorProfile,
    StudentProfile,
    SupervisorProfile,
    User,
)
from apps.administration.models import (
    AccountApproval,
    AuditLog,
    CoordinatorPermission,
    Permission,
)
from apps.applications.models import Application
from apps.notifications.models import Notification
from apps.opportunities.models import Opportunity
from apps.organizations.models import Organisation
from apps.placements.models import Placement
from apps.reports.models import Evaluation, InternshipReport
from apps.supervision.models import StudentAttendance


DOMAIN_MODELS = (
    User,
    StudentProfile,
    CoordinatorProfile,
    SupervisorProfile,
    Organisation,
    Opportunity,
    Application,
    Placement,
    InternshipReport,
    Evaluation,
    Notification,
    AccountApproval,
    AuditLog,
    Permission,
    CoordinatorPermission,
    StudentAttendance,
)


class ProtectedDomainAPITests(TestCase):
    @classmethod
    def setUpClass(cls):
        if connection.vendor != "postgresql":
            raise RuntimeError(
                "ProtectedDomainAPITests require leap_backend.test_settings and local PostgreSQL."
            )
        database_name = (connection.settings_dict.get("NAME") or "").lower()
        host = (connection.settings_dict.get("HOST") or "").lower()
        port = str(connection.settings_dict.get("PORT") or "")
        parallel_suffix = database_name[len("test_digital_leap_test"):]
        valid_database_name = (
            database_name == "test_digital_leap_test"
            or (
                parallel_suffix.startswith("_")
                and parallel_suffix[1:].isdigit()
            )
        )
        if (
            host not in {"127.0.0.1", "localhost", "::1"}
            or not port.isdigit()
            or not valid_database_name
        ):
            raise RuntimeError(
                "ProtectedDomainAPITests require Django's isolated "
                "test_digital_leap_test PostgreSQL database."
            )
        cls._created_domain_models = []
        existing_tables = set(connection.introspection.table_names())
        if "users" not in existing_tables:
            raise RuntimeError(
                "The disposable test database is missing the users table created "
                "by apps.accounts.test_migrations."
            )
        with connection.schema_editor() as editor:
            for model in DOMAIN_MODELS:
                if model._meta.db_table in existing_tables:
                    continue
                managed = model._meta.managed
                model._meta.managed = True
                try:
                    editor.create_model(model)
                finally:
                    model._meta.managed = managed
                cls._created_domain_models.append(model)
        try:
            super().setUpClass()
        except Exception:
            cls._drop_domain_tables()
            raise

    @classmethod
    def tearDownClass(cls):
        try:
            super().tearDownClass()
        finally:
            cls._drop_domain_tables()

    @classmethod
    def _drop_domain_tables(cls):
        if not getattr(cls, "_created_domain_models", None):
            return
        with connection.schema_editor() as editor:
            for model in reversed(cls._created_domain_models):
                managed = model._meta.managed
                model._meta.managed = True
                try:
                    editor.delete_model(model)
                finally:
                    model._meta.managed = managed
        cls._created_domain_models = []

    def setUp(self):
        self.client = APIClient()

    def make_user(self, role, email, department=None, status="approved", name=None):
        user = User.objects.create_user(
            email=email,
            password="Secure-Test-Password-948!x",
            full_name=name or email.split("@")[0].replace(".", " ").title(),
            role=role,
            account_status=status,
        )
        suffix = User.objects.count()
        if role == "student":
            StudentProfile.objects.create(
                user=user,
                student_id=905000000 + suffix,
                programme="Computer Science",
                department=department,
                year_of_study=4,
            )
        elif role == "coordinator":
            CoordinatorProfile.objects.create(
                user=user,
                coordinator_id=905010000 + suffix,
                staff_department=department,
            )
        elif role == "supervisor":
            SupervisorProfile.objects.create(
                user=user,
                supervisor_id=905020000 + suffix,
                staff_department=department,
                position="Lecturer",
            )
        return user

    def grant_coordinator_permissions(self, coordinator_user, department=None):
        for code, name in (
            ("view_pending_students", "View Pending Students"),
            ("approve_students", "Approve Students"),
            ("reject_students", "Reject Students"),
        ):
            permission, _ = Permission.objects.get_or_create(
                code=code, defaults={"name": name}
            )
            CoordinatorPermission.objects.get_or_create(
                coordinator=coordinator_user.coordinator_profile,
                permission=permission,
                department=department,
                defaults={"granted_by": None},
            )

    def make_opportunity(self):
        organisation = Organisation.objects.create(
            organisation_name="Freetown Tech Hub",
            country="Sierra Leone",
            status="active",
        )
        opportunity = Opportunity.objects.create(
            organisation=organisation,
            title="Software Internship",
            status="open",
            available_positions=2,
        )
        return organisation, opportunity

    def make_placement(self, student, supervisor=None, application=None):
        organisation, opportunity = self.make_opportunity()
        if application is None:
            application = Application.objects.create(
                student=student.student_profile,
                internship=opportunity,
                status="approved",
            )
        return Placement.objects.create(
            application=application,
            student=student.student_profile,
            organisation=organisation,
            supervisor=supervisor.supervisor_profile if supervisor else None,
            start_date=date(2026, 9, 1),
            end_date=date(2027, 1, 31),
            status="active",
        )

    def test_registration_is_pending_and_only_department_coordinator_can_approve(self):
        response = self.client.post(
            "/api/v1/auth/register/",
            {
                "first_name": "Aminata",
                "last_name": "Koroma",
                "email": "aminata@example.test",
                "password": "Strong-Registration-Password-948!x",
                "student_number": 905000111,
                "programme": "Computer Science",
                "department": "Engineering",
                "year_of_study": 4,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.data["authenticated"])
        student = User.objects.get(email="aminata@example.test")
        self.assertEqual(student.account_status, "pending")
        self.assertEqual(student.student_profile.user_id, student.pk)

        coordinator = self.make_user(
            "coordinator", "coordinator@example.test", "Engineering"
        )
        self.grant_coordinator_permissions(coordinator)
        other_coordinator = self.make_user(
            "coordinator", "other@example.test", "Business"
        )
        self.grant_coordinator_permissions(other_coordinator)
        self.client.force_authenticate(user=other_coordinator)
        self.assertEqual(
            self.client.post(
                "/api/v1/account-approvals/",
                {"user_id": student.pk, "decision": "approved"},
                format="json",
            ).status_code,
            404,
        )

        self.client.force_authenticate(user=coordinator)
        pending = self.client.get("/api/v1/account-approvals/")
        self.assertEqual(pending.status_code, 200)
        self.assertEqual([item["id"] for item in pending.data], [str(student.pk)])
        approved = self.client.post(
            "/api/v1/account-approvals/",
            {
                "user_id": student.pk,
                "decision": "approved",
                "remarks": "Verified by the department coordinator.",
            },
            format="json",
        )
        self.assertEqual(approved.status_code, 201)
        student.refresh_from_db()
        self.assertEqual(student.account_status, "approved")
        self.assertEqual(AccountApproval.objects.count(), 1)
        self.assertEqual(AuditLog.objects.count(), 1)

        self.client.force_authenticate(user=student)
        self.assertEqual(self.client.get("/api/v1/account-approvals/").status_code, 403)

    def test_cookie_login_refresh_logout_and_csrf(self):
        user = self.make_user("student", "login@example.test", "Engineering")
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get("/api/v1/auth/csrf/").data["csrfToken"]
        missing_csrf = client.post(
            "/api/v1/auth/login/",
            {"email": user.email, "password": "Secure-Test-Password-948!x"},
            format="json",
        )
        self.assertEqual(missing_csrf.status_code, 403)
        client.credentials(HTTP_X_CSRFTOKEN=csrf)
        login = client.post(
            "/api/v1/auth/login/",
            {"email": user.email, "password": "Secure-Test-Password-948!x"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.assertTrue(login.cookies["leap_access"]["httponly"])
        self.assertTrue(login.cookies["leap_refresh"]["httponly"])
        self.assertEqual(client.get("/api/v1/auth/me/").status_code, 200)

        client.cookies["leap_access"] = "expired-access-token"
        refreshed = client.post("/api/v1/auth/refresh/", {}, format="json")
        self.assertEqual(refreshed.status_code, 200)
        self.assertEqual(client.get("/api/v1/auth/me/").status_code, 200)
        logout = client.post("/api/v1/auth/logout/", {}, format="json")
        self.assertEqual(logout.status_code, 200)
        self.assertEqual(client.get("/api/v1/auth/me/").status_code, 401)

    def test_student_profile_is_private_and_role_is_not_mutable(self):
        student = self.make_user("student", "student@example.test", "Engineering")
        other = self.make_user("student", "other-student@example.test", "Business")
        self.client.force_authenticate(user=student)

        self.assertEqual(
            self.client.get(f"/api/v1/students/{student.pk}/").status_code,
            200,
        )
        self.assertEqual(
            self.client.get(f"/api/v1/students/{other.pk}/").status_code,
            404,
        )
        updated = self.client.patch(
            f"/api/v1/students/{student.pk}/",
            {"full_name": "Updated Name", "role": "coordinator"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        student.refresh_from_db()
        self.assertEqual(student.role, "student")
        self.assertEqual(student.full_name, "Updated Name")
        self.assertEqual(
            self.client.post(
                "/api/v1/account-approvals/",
                {"user_id": student.pk, "decision": "approved"},
                format="json",
            ).status_code,
            403,
        )

    def test_opportunities_are_read_only_and_role_scoped(self):
        student = self.make_user("student", "opportunity-student@example.test", "Engineering")
        coordinator = self.make_user(
            "coordinator", "opportunity-coordinator@example.test", "Engineering"
        )
        supervisor = self.make_user(
            "supervisor", "opportunity-supervisor@example.test", "Engineering"
        )
        organisation, open_opportunity = self.make_opportunity()
        closed_opportunity = Opportunity.objects.create(
            organisation=organisation,
            title="Closed Internship",
            status="closed",
            available_positions=1,
        )

        self.assertEqual(self.client.get("/api/v1/opportunities/").status_code, 401)
        self.client.force_authenticate(user=student)
        student_list = self.client.get("/api/v1/opportunities/")
        self.assertEqual(student_list.status_code, 200)
        self.assertEqual(
            [item["id"] for item in student_list.data["results"]],
            [str(open_opportunity.pk)],
        )
        self.assertEqual(
            self.client.get(
                f"/api/v1/opportunities/{closed_opportunity.pk}/"
            ).status_code,
            404,
        )

        self.client.force_authenticate(user=coordinator)
        self.assertEqual(
            len(self.client.get("/api/v1/opportunities/").data["results"]),
            2,
        )
        self.client.force_authenticate(user=supervisor)
        self.assertEqual(
            self.client.get("/api/v1/opportunities/").data["results"],
            [],
        )

    def test_application_submission_review_and_student_scoping(self):
        student = self.make_user("student", "applicant@example.test", "Engineering")
        other_student = self.make_user("student", "other-applicant@example.test", "Business")
        coordinator = self.make_user("coordinator", "reviewer@example.test", "Engineering")
        other_coordinator = self.make_user("coordinator", "other-reviewer@example.test", "Business")
        _, opportunity = self.make_opportunity()

        self.client.force_authenticate(user=student)
        submitted = self.client.post(
            "/api/v1/applications/",
            {
                "internship_id": opportunity.pk,
                "cover_letter": "A sufficiently detailed application letter.",
            },
            format="json",
        )
        self.assertEqual(submitted.status_code, 201)
        application_id = submitted.data["id"]
        listed = self.client.get("/api/v1/applications/")
        self.assertEqual([item["id"] for item in listed.data["results"]], [application_id])

        self.client.force_authenticate(user=other_student)
        self.assertEqual(
            self.client.get(f"/api/v1/applications/{application_id}/").status_code,
            404,
        )
        self.client.force_authenticate(user=other_coordinator)
        self.assertEqual(
            self.client.post(
                f"/api/v1/applications/{application_id}/review/",
                {"decision": "approved"},
                format="json",
            ).status_code,
            404,
        )
        self.client.force_authenticate(user=coordinator)
        reviewed = self.client.post(
            f"/api/v1/applications/{application_id}/review/",
            {"decision": "approved", "remarks": "Approved."},
            format="json",
        )
        self.assertEqual(reviewed.status_code, 200)
        self.assertEqual(reviewed.data["status"], "approved")

    def test_placement_creation_and_supervisor_assignment_validate_scope(self):
        student = self.make_user("student", "placement-student@example.test", "Engineering")
        coordinator = self.make_user("coordinator", "placement-coordinator@example.test", "Engineering")
        supervisor = self.make_user("supervisor", "supervisor@example.test", "Engineering")
        other_supervisor = self.make_user("supervisor", "other-supervisor@example.test", "Business")
        organisation, opportunity = self.make_opportunity()
        application = Application.objects.create(
            student=student.student_profile,
            internship=opportunity,
            status="approved",
        )

        self.client.force_authenticate(user=coordinator)
        created = self.client.post(
            "/api/v1/placements/",
            {
                "application_id": application.pk,
                "start_date": "2026-09-01",
                "end_date": "2027-01-31",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["student_id"], str(student.pk))
        self.assertEqual(created.data["organisation_id"], str(organisation.pk))
        placement_id = created.data["id"]

        rejected = self.client.post(
            f"/api/v1/placements/{placement_id}/assign-supervisor/",
            {"supervisor_id": other_supervisor.pk},
            format="json",
        )
        self.assertEqual(rejected.status_code, 404)
        assigned = self.client.post(
            f"/api/v1/placements/{placement_id}/assign-supervisor/",
            {"supervisor_id": supervisor.pk},
            format="json",
        )
        self.assertEqual(assigned.status_code, 200)
        self.assertEqual(assigned.data["supervisor_id"], str(supervisor.pk))

        self.client.force_authenticate(user=supervisor)
        self.assertEqual(
            self.client.post(
                "/api/v1/placements/",
                {
                    "application_id": application.pk,
                    "start_date": "2026-09-01",
                    "end_date": "2027-01-31",
                },
                format="json",
            ).status_code,
            403,
        )

    def test_reports_and_evaluations_are_limited_to_assigned_supervisor(self):
        student = self.make_user("student", "report-student@example.test", "Engineering")
        other_student = self.make_user(
            "student", "report-other-student@example.test", "Business"
        )
        supervisor = self.make_user("supervisor", "report-supervisor@example.test", "Engineering")
        other_supervisor = self.make_user("supervisor", "report-other@example.test", "Engineering")
        placement = self.make_placement(student, supervisor)

        self.client.force_authenticate(user=student)
        report = self.client.post(
            "/api/v1/reports/",
            {
                "placement_id": placement.pk,
                "report_title": "Monthly report",
                "report_type": "Month 1",
                "report_content": "Work completed and learning outcomes for the month.",
            },
            format="json",
        )
        self.assertEqual(report.status_code, 201)
        self.assertNotIn("file_url", report.data)
        report_id = report.data["id"]

        self.client.force_authenticate(user=other_student)
        self.assertEqual(
            self.client.get(f"/api/v1/reports/{report_id}/").status_code,
            404,
        )
        self.client.force_authenticate(user=other_supervisor)
        self.assertEqual(
            self.client.post(
                f"/api/v1/reports/{report_id}/review/",
                {"decision": "approved", "feedback": "Reviewed."},
                format="json",
            ).status_code,
            404,
        )
        self.client.force_authenticate(user=supervisor)
        reviewed = self.client.post(
            f"/api/v1/reports/{report_id}/review/",
            {"decision": "approved", "feedback": "Reviewed."},
            format="json",
        )
        self.assertEqual(reviewed.status_code, 200)

        evaluation = self.client.post(
            "/api/v1/evaluations/",
            {
                "placement_id": placement.pk,
                "evaluation_type": "Final evaluation",
                "performance_score": "88.50",
                "comments": "Good progress.",
            },
            format="json",
        )
        self.assertEqual(evaluation.status_code, 201)
        updated = self.client.patch(
            f"/api/v1/evaluations/{evaluation.data['id']}/",
            {"performance_score": "92.00", "comments": "Updated review."},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["performance_score"], "92.00")
        self.client.force_authenticate(user=other_supervisor)
        self.assertEqual(
            self.client.patch(
                f"/api/v1/evaluations/{evaluation.data['id']}/",
                {"comments": "Unauthorized edit"},
                format="json",
            ).status_code,
            404,
        )

    def test_attendance_and_notifications_are_scoped_and_mutations_authorized(self):
        student = self.make_user("student", "attendance-student@example.test", "Engineering")
        other_student = self.make_user("student", "attendance-other@example.test", "Business")
        supervisor = self.make_user("supervisor", "attendance-supervisor@example.test", "Engineering")
        placement = self.make_placement(student, supervisor)
        notification = Notification.objects.create(
            user=student,
            title="Report received",
            message="Your report has been received.",
            notification_type="report",
            is_read=False,
        )

        self.client.force_authenticate(user=student)
        notifications = self.client.get("/api/v1/notifications/")
        self.assertEqual(notifications.status_code, 200)
        self.assertEqual(len(notifications.data["results"]), 1)
        self.assertEqual(
            self.client.post(
                f"/api/v1/notifications/{notification.pk}/mark-read/",
                {},
                format="json",
            ).status_code,
            200,
        )
        self.client.force_authenticate(user=other_student)
        self.assertEqual(
            self.client.post(
                f"/api/v1/notifications/{notification.pk}/mark-read/",
                {},
                format="json",
            ).status_code,
            404,
        )

        self.client.force_authenticate(user=supervisor)
        attendance = self.client.post(
            "/api/v1/attendance/",
            {
                "placement_id": placement.pk,
                "attendance_date": "2026-12-01",
                "check_in": "09:00",
                "check_out": "17:00",
                "status": "present",
                "remarks": "On time.",
            },
            format="json",
        )
        self.assertEqual(attendance.status_code, 201)
        self.assertEqual(attendance.data["student_id"], str(student.pk))
        self.client.force_authenticate(user=other_student)
        self.assertEqual(
            self.client.get(f"/api/v1/attendance/{attendance.data['id']}/").status_code,
            404,
        )
        self.client.force_authenticate(user=student)
        self.assertEqual(self.client.get("/api/v1/attendance/").status_code, 200)
        self.assertEqual(
            self.client.post(
                "/api/v1/attendance/",
                {
                    "placement_id": placement.pk,
                    "attendance_date": "2026-12-02",
                    "status": "present",
                },
                format="json",
            ).status_code,
            403,
        )

    def test_postgresql_domain_columns_and_constraints(self):
        student = self.make_user("student", "schema-student@example.test", "Engineering")
        self.assertEqual(student.student_profile.pk, student.pk)
        self.assertIsInstance(student.pk, int)

        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT data_type, is_nullable, is_identity, identity_generation
                FROM information_schema.columns
                WHERE table_schema = current_schema()
                  AND table_name = 'users'
                  AND column_name = 'id'
                """
            )
            user_id_metadata = cursor.fetchone()
            self.assertEqual(user_id_metadata[0], "bigint")
            self.assertEqual(user_id_metadata[2], "YES")
            cursor.execute(
                """
                SELECT data_type, is_nullable, is_identity
                FROM information_schema.columns
                WHERE table_schema = current_schema()
                  AND table_name = 'student_profiles'
                  AND column_name = 'id'
                """
            )
            profile_id_metadata = cursor.fetchone()
            self.assertEqual(profile_id_metadata, ("bigint", "NO", "NO"))

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                StudentProfile.objects.create(
                    user_id=9223372036854775806,
                    student_id=905000999,
                    programme="Computer Science",
                )
                connection.check_constraints()

        organisation, opportunity = self.make_opportunity()
        application = Application.objects.create(
            student=student.student_profile,
            internship=opportunity,
            status="approved",
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Application.objects.create(
                    student=student.student_profile,
                    internship=opportunity,
                    status="pending",
                )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Placement.objects.create(
                    application=application,
                    student=student.student_profile,
                    organisation=organisation,
                    start_date=date(2027, 1, 1),
                    end_date=date(2026, 1, 1),
                )

    def test_coordinator_without_granular_permission_cannot_review(self):
        student = self.make_user(
            "student", "unpermissioned@example.test", "Engineering", status="pending"
        )
        coordinator = self.make_user(
            "coordinator", "noperm@example.test", "Engineering"
        )
        self.client.force_authenticate(user=coordinator)
        self.assertEqual(self.client.get("/api/v1/account-approvals/").status_code, 403)
        self.assertEqual(
            self.client.post(
                "/api/v1/account-approvals/",
                {"user_id": student.pk, "decision": "approved"},
                format="json",
            ).status_code,
            403,
        )
        student.refresh_from_db()
        self.assertEqual(student.account_status, "pending")

    def test_admin_coordinator_provision_stores_department(self):
        admin = self.make_user("admin", "provision-admin@example.test")
        self.client.force_authenticate(user=admin)
        created = self.client.post(
            "/api/v1/admin/coordinators/",
            {
                "full_name": "Provisioned Coordinator",
                "email": "provisioned-coord@example.test",
                "password": "Qz7!mXv2plok-Desktop-77",
                "staff_department": "Engineering",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.content)
        coordinator = User.objects.get(email="provisioned-coord@example.test")
        self.assertEqual(coordinator.coordinator_profile.staff_department, "Engineering")

    def test_initial_admin_setup_is_open_once_then_closed(self):
        User.objects.filter(role="admin").delete()
        client = APIClient(enforce_csrf_checks=True)
        status = client.get("/api/v1/admin/setup/status/")
        self.assertEqual(status.status_code, 200)
        self.assertTrue(status.data["setupAvailable"])

        csrf = client.get("/api/v1/auth/csrf/").data["csrfToken"]
        client.credentials(HTTP_X_CSRFTOKEN=csrf)
        payload = {
            "full_name": "Lead Administrator",
            "email": "lead-admin@example.test",
            "password": "Str0ng-Setup-Pass-948!x",
            "confirm_password": "Str0ng-Setup-Pass-948!x",
        }
        created = client.post("/api/v1/admin/setup/provision/", payload, format="json")
        self.assertEqual(created.status_code, 201, created.content)
        admin = User.objects.get(email="lead-admin@example.test")
        self.assertEqual(admin.role, "admin")
        self.assertEqual(admin.account_status, "approved")

        second = client.post(
            "/api/v1/admin/setup/provision/",
            {**payload, "email": "second-admin@example.test"},
            format="json",
        )
        self.assertEqual(second.status_code, 403)
        self.assertFalse(User.objects.filter(email="second-admin@example.test").exists())

    def test_admin_permission_management_crud(self):
        admin = self.make_user("admin", "perm-admin@example.test")
        coordinator = self.make_user("coordinator", "perm-coord@example.test", "Engineering")
        Permission.objects.get_or_create(
            code="approve_students", defaults={"name": "Approve Students"}
        )
        self.client.force_authenticate(user=admin)
        created = self.client.post(
            "/api/v1/admin/coordinator-permissions/",
            {
                "coordinator_id": coordinator.coordinator_profile.pk,
                "permission_code": "approve_students",
                "department": "Engineering",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.content)
        assignment_id = created.data["id"]

        updated = self.client.patch(
            f"/api/v1/admin/coordinator-permissions/{assignment_id}/",
            {"department": "Business"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200, updated.content)
        self.assertEqual(updated.data["department"], "Business")

        self.client.force_authenticate(user=coordinator)
        self.assertEqual(
            self.client.get("/api/v1/admin/coordinator-permissions/").status_code, 403
        )

        self.client.force_authenticate(user=admin)
        revoked = self.client.delete(
            f"/api/v1/admin/coordinator-permissions/{assignment_id}/"
        )
        self.assertEqual(revoked.status_code, 204)
        self.assertFalse(CoordinatorPermission.objects.filter(pk=assignment_id).exists())

    def test_admin_cannot_approve_pending_student_and_admin_dashboard(self):
        admin = self.make_user("admin", "guard-admin@example.test")
        pending_student = self.make_user(
            "student", "guard-pending@example.test", "Engineering", status="pending"
        )
        self.client.force_authenticate(user=admin)
        blocked = self.client.post(
            f"/api/v1/admin/users/{pending_student.pk}/set-account-status/",
            {"account_status": "approved"},
            format="json",
        )
        self.assertEqual(blocked.status_code, 403)
        pending_student.refresh_from_db()
        self.assertEqual(pending_student.account_status, "pending")

        dashboard = self.client.get("/api/v1/analytics/dashboard/")
        self.assertEqual(dashboard.status_code, 200)
        labels = [item["label"] for item in dashboard.data["stats"]]
        self.assertIn("Total users", labels)
