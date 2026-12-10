from django.db import models
from django.db.models import Q, Value
from django.db.models.functions import Now
from apps.accounts.models import CoordinatorProfile, StudentProfile, SupervisorProfile
from apps.applications.models import Application
from apps.organizations.models import Organisation


class Placement(models.Model):
    id = models.BigAutoField(primary_key=True)
    application = models.OneToOneField(
        Application,
        db_column="application_id",
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name="placement",
    )
    student = models.ForeignKey(
        StudentProfile,
        db_column="student_id",
        on_delete=models.DO_NOTHING,
        related_name="placements",
    )
    organisation = models.ForeignKey(
        Organisation,
        db_column="organisation_id",
        on_delete=models.DO_NOTHING,
        related_name="placements",
    )
    supervisor = models.ForeignKey(
        SupervisorProfile,
        db_column="supervisor_id",
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name="placements",
    )
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.TextField(null=True, blank=True, db_default=Value("active"))
    assigned_by = models.ForeignKey(
        CoordinatorProfile,
        db_column="assigned_by",
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name="assigned_placements",
    )
    created_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "placements"
        constraints = [
            models.CheckConstraint(
                condition=Q(end_date__gt=models.F("start_date")),
                name="placements_check",
            ),
        ]

    @property
    def opportunity(self):
        return self.application.internship if self.application_id else None

    @property
    def organization(self):
        return self.organisation
