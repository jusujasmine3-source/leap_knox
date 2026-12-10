from django.db import IntegrityError, transaction
from apps.accounts.services import write_audit_log
from apps.placements.models import Placement
from .models import StudentAttendance


class AttendanceWorkflowError(Exception):
    pass


@transaction.atomic
def record_attendance(*, placement, supervisor_profile, attendance_date,
                      check_in, check_out, status, remarks=None):
    placement = Placement.objects.select_for_update().get(pk=placement.pk)
    if placement.supervisor_id != supervisor_profile.pk:
        raise AttendanceWorkflowError("Supervisor is not assigned to this placement.")
    if check_in and check_out and check_out < check_in:
        raise AttendanceWorkflowError("Check-out cannot precede check-in.")
    try:
        with transaction.atomic():
            attendance = StudentAttendance.objects.create(
                placement=placement,
                student=placement.student,
                attendance_date=attendance_date,
                check_in=check_in,
                check_out=check_out,
                status=status,
                remarks=remarks or None,
                recorded_by=supervisor_profile,
            )
            write_audit_log(
                user=supervisor_profile.user,
                action="attendance_recorded",
                table_name="student_attendance",
                record_id=attendance.pk,
                description="Supervisor recorded student attendance.",
            )
            return attendance
    except IntegrityError as exc:
        raise AttendanceWorkflowError(
            "Attendance already exists for this placement and date."
        ) from exc
