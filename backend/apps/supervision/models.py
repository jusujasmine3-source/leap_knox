from django.db import models
from django.db.models import Q
from django.db.models.functions import Now
from apps.accounts.models import StudentProfile, SupervisorProfile
from apps.placements.models import Placement


class StudentAttendance(models.Model):
    id = models.BigAutoField(primary_key=True)
    placement = models.ForeignKey(
        Placement,
        db_column="placement_id",
        on_delete=models.DO_NOTHING,
        related_name="attendance_records",
    )
    student = models.ForeignKey(
        StudentProfile,
        db_column="student_id",
        on_delete=models.DO_NOTHING,
        related_name="attendance_records",
    )
    attendance_date = models.DateField()
    check_in = models.TimeField(null=True, blank=True)
    check_out = models.TimeField(null=True, blank=True)
    status = models.TextField(
        choices=(("present", "Present"), ("absent", "Absent"), ("late", "Late"), ("excused", "Excused")),
    )
    remarks = models.TextField(null=True, blank=True)
    recorded_by = models.ForeignKey(
        SupervisorProfile,
        db_column="recorded_by",
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name="recorded_attendance",
    )
    created_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "student_attendance"
        constraints = [
            models.UniqueConstraint(
                fields=("placement", "attendance_date"),
                name="student_attendance_placement_id_attendance_date_key",
            ),
            models.CheckConstraint(
                condition=Q(check_out__isnull=True)
                | Q(check_in__isnull=True)
                | Q(check_out__gte=models.F("check_in")),
                name="student_attendance_check",
            ),
            models.CheckConstraint(
                condition=Q(status__in=("present", "absent", "late", "excused")),
                name="student_attendance_status_check",
            ),
        ]
