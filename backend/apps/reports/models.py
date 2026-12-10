from django.db import models
from django.db.models import Q, Value
from django.db.models.functions import Now
from apps.accounts.models import StudentProfile, SupervisorProfile
from apps.placements.models import Placement


class InternshipReport(models.Model):
    id = models.BigAutoField(primary_key=True)
    placement = models.ForeignKey(
        Placement,
        db_column="placement_id",
        on_delete=models.DO_NOTHING,
        related_name="reports",
    )
    student = models.ForeignKey(
        StudentProfile,
        db_column="student_id",
        on_delete=models.DO_NOTHING,
        related_name="reports",
    )
    report_title = models.TextField()
    report_type = models.TextField()
    report_content = models.TextField(null=True, blank=True)
    file_url = models.TextField(null=True, blank=True)
    status = models.TextField(null=True, blank=True, db_default=Value("draft"))
    supervisor_feedback = models.TextField(null=True, blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(
        SupervisorProfile,
        db_column="reviewed_by",
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name="reviewed_reports",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "reports"

    @property
    def title(self):
        return self.report_title

    @property
    def content(self):
        return self.report_content

    @property
    def feedback(self):
        return self.supervisor_feedback


class UnboundedNumericField(models.Field):
    def db_type(self, connection):
        return "numeric"

    def get_internal_type(self):
        return "DecimalField"


class Evaluation(models.Model):
    id = models.BigAutoField(primary_key=True)
    placement = models.ForeignKey(
        Placement,
        db_column="placement_id",
        on_delete=models.DO_NOTHING,
        related_name="evaluations",
    )
    student = models.ForeignKey(
        StudentProfile,
        db_column="student_id",
        on_delete=models.DO_NOTHING,
        related_name="evaluations",
    )
    supervisor = models.ForeignKey(
        SupervisorProfile,
        db_column="supervisor_id",
        on_delete=models.DO_NOTHING,
        related_name="evaluations",
    )
    evaluation_type = models.TextField()
    performance_score = UnboundedNumericField(null=True, blank=True)
    strengths = models.TextField(null=True, blank=True)
    weaknesses = models.TextField(null=True, blank=True)
    recommendations = models.TextField(null=True, blank=True)
    comments = models.TextField(null=True, blank=True)
    status = models.TextField(null=True, blank=True, db_default=Value("pending"))
    evaluated_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "evaluations"
        constraints = [
            models.CheckConstraint(
                condition=Q(performance_score__isnull=True)
                | Q(performance_score__gte=0, performance_score__lte=100),
                name="evaluations_performance_score_check",
            ),
        ]
