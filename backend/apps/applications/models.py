from django.db import models
from django.db.models import Value
from django.db.models.functions import Now
from apps.accounts.models import CoordinatorProfile, StudentProfile
from apps.opportunities.models import Opportunity


class Application(models.Model):
    id = models.BigAutoField(primary_key=True)
    student = models.ForeignKey(
        StudentProfile,
        db_column="student_id",
        on_delete=models.DO_NOTHING,
        related_name="applications",
    )
    internship = models.ForeignKey(
        Opportunity,
        db_column="internship_id",
        on_delete=models.DO_NOTHING,
        related_name="applications",
    )
    cover_letter = models.TextField(null=True, blank=True)
    cv_url = models.TextField(null=True, blank=True)
    status = models.TextField(null=True, blank=True, db_default=Value("pending"))
    reviewed_by = models.ForeignKey(
        CoordinatorProfile,
        db_column="reviewed_by",
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name="reviewed_applications",
    )
    review_remarks = models.TextField(null=True, blank=True)
    submitted_at = models.DateTimeField(null=True, db_default=Now())
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "applications"
        constraints = [
            models.UniqueConstraint(
                fields=("student", "internship"),
                name="applications_student_id_internship_id_key",
            ),
        ]
