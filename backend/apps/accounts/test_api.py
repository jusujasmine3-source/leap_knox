from django.test import SimpleTestCase
from django.db import models
from apps.accounts.models import CoordinatorProfile, StudentProfile, SupervisorProfile, User
from apps.administration.models import AccountApproval, AuditLog
from apps.applications.models import Application
from apps.notifications.models import Notification
from apps.opportunities.models import Opportunity
from apps.organizations.models import Organisation
from apps.placements.models import Placement
from apps.reports.models import Evaluation, InternshipReport
from apps.supervision.models import StudentAttendance


EXPECTED_TABLES_AND_COLUMNS = {
    User: ("users", {
        "id", "full_name", "email", "password_hash", "phone", "role",
        "account_status", "created_at", "updated_at",
    }),
    StudentProfile: ("student_profiles", {
        "id", "student_id", "programme", "department", "year_of_study",
        "academic_level", "created_at",
    }),
    CoordinatorProfile: ("coordinator_profiles", {
        "id", "coordinator_id", "staff_department", "created_at",
    }),
    SupervisorProfile: ("supervisor_profiles", {
        "id", "supervisor_id", "staff_department", "position", "created_at",
    }),
    Organisation: ("organisations", {
        "id", "organisation_name", "industry", "address", "city", "country",
        "email", "phone", "website", "description", "status", "created_at",
    }),
    Opportunity: ("internships", {
        "id", "organisation_id", "title", "description", "requirements",
        "location", "available_positions", "application_deadline", "start_date",
        "end_date", "status", "created_at",
    }),
    Application: ("applications", {
        "id", "student_id", "internship_id", "cover_letter", "cv_url", "status",
        "reviewed_by", "review_remarks", "submitted_at", "reviewed_at",
    }),
    Placement: ("placements", {
        "id", "application_id", "student_id", "organisation_id", "supervisor_id",
        "start_date", "end_date", "status", "assigned_by", "created_at",
    }),
    InternshipReport: ("reports", {
        "id", "placement_id", "student_id", "report_title", "report_type",
        "report_content", "file_url", "status", "supervisor_feedback",
        "submitted_at", "reviewed_by", "reviewed_at", "created_at",
    }),
    Evaluation: ("evaluations", {
        "id", "placement_id", "student_id", "supervisor_id", "evaluation_type",
        "performance_score", "strengths", "weaknesses", "recommendations",
        "comments", "status", "evaluated_at",
    }),
    Notification: ("notifications", {
        "id", "user_id", "title", "message", "notification_type", "is_read",
        "created_at",
    }),
    AccountApproval: ("account_approvals", {
        "id", "user_id", "coordinator_id", "decision", "remarks", "reviewed_at",
    }),
    AuditLog: ("audit_logs", {
        "id", "user_id", "action", "table_name", "record_id", "description",
        "created_at",
    }),
    StudentAttendance: ("student_attendance", {
        "id", "placement_id", "student_id", "attendance_date", "check_in",
        "check_out", "status", "remarks", "recorded_by", "created_at",
    }),
}


class ProtectedDomainModelMetadataTests(SimpleTestCase):
    def test_all_protected_tables_have_exact_unmanaged_columns(self):
        self.assertEqual(len(EXPECTED_TABLES_AND_COLUMNS), 14)
        for model, (table_name, expected_columns) in EXPECTED_TABLES_AND_COLUMNS.items():
            with self.subTest(table=table_name):
                self.assertFalse(model._meta.managed)
                self.assertEqual(model._meta.db_table, table_name)
                self.assertEqual(
                    {field.column for field in model._meta.local_fields},
                    expected_columns,
                )

    def test_identity_primary_keys_use_bigint_and_profiles_share_user_ids(self):
        profile_models = (StudentProfile, CoordinatorProfile, SupervisorProfile)
        for model in EXPECTED_TABLES_AND_COLUMNS:
            with self.subTest(model=model.__name__):
                if model in profile_models:
                    field = model._meta.pk
                    self.assertIsInstance(field, models.OneToOneField)
                    self.assertEqual(field.column, "id")
                    self.assertIs(field.remote_field.model, User)
                else:
                    self.assertIsInstance(model._meta.pk, models.BigAutoField)

    def test_database_foreign_key_targets_are_profile_scoped(self):
        expected_targets = {
            (StudentProfile, "user"): User,
            (CoordinatorProfile, "user"): User,
            (SupervisorProfile, "user"): User,
            (Opportunity, "organisation"): Organisation,
            (Application, "student"): StudentProfile,
            (Application, "internship"): Opportunity,
            (Application, "reviewed_by"): CoordinatorProfile,
            (Placement, "application"): Application,
            (Placement, "student"): StudentProfile,
            (Placement, "organisation"): Organisation,
            (Placement, "supervisor"): SupervisorProfile,
            (Placement, "assigned_by"): CoordinatorProfile,
            (InternshipReport, "placement"): Placement,
            (InternshipReport, "student"): StudentProfile,
            (InternshipReport, "reviewed_by"): SupervisorProfile,
            (Evaluation, "placement"): Placement,
            (Evaluation, "student"): StudentProfile,
            (Evaluation, "supervisor"): SupervisorProfile,
            (Notification, "user"): User,
            (AccountApproval, "user"): User,
            (AccountApproval, "coordinator"): CoordinatorProfile,
            (AuditLog, "user"): User,
            (StudentAttendance, "placement"): Placement,
            (StudentAttendance, "student"): StudentProfile,
            (StudentAttendance, "recorded_by"): SupervisorProfile,
        }
        for (model, field_name), target in expected_targets.items():
            with self.subTest(model=model.__name__, field=field_name):
                field = model._meta.get_field(field_name)
                self.assertIsInstance(field, models.ForeignKey)
                self.assertIs(field.remote_field.model, target)
                target_field = field.target_field
                while isinstance(target_field, models.ForeignKey):
                    target_field = target_field.target_field
                self.assertEqual(target_field.get_internal_type(), "BigAutoField")

    def test_nullable_and_unique_relationships_are_preserved(self):
        self.assertTrue(User._meta.get_field("password").null)
        self.assertTrue(User._meta.get_field("phone").null)
        self.assertTrue(Placement._meta.get_field("application").null)
        self.assertTrue(Placement._meta.get_field("supervisor").null)
        self.assertTrue(Placement._meta.get_field("assigned_by").null)
        self.assertTrue(StudentAttendance._meta.get_field("recorded_by").null)
        self.assertTrue(StudentProfile._meta.get_field("student_id").unique)
        self.assertIsInstance(Placement._meta.get_field("application"), models.OneToOneField)
        self.assertTrue(
            any(
                constraint.fields == ("student", "internship")
                for constraint in Application._meta.constraints
            )
        )
        self.assertEqual(
            Evaluation._meta.get_field("performance_score").db_type(None),
            "numeric",
        )

    def test_documented_user_cascade_delete_relationships(self):
        for model in (StudentProfile, CoordinatorProfile, SupervisorProfile):
            with self.subTest(model=model.__name__):
                field = model._meta.get_field("user")
                self.assertTrue(field.remote_field.on_delete == models.CASCADE)

        notification_user = Notification._meta.get_field("user")
        self.assertTrue(notification_user.remote_field.on_delete == models.CASCADE)
