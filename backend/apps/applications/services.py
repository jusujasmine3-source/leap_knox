from django.db import IntegrityError, transaction
from django.utils import timezone
from apps.accounts.services import write_audit_log
from apps.notifications.models import Notification
from .models import Application


class ApplicationWorkflowError(Exception):
    pass


@transaction.atomic
def submit_application(*, student_profile, internship, cover_letter):
    if internship.status != "open":
        raise ApplicationWorkflowError("This internship is not accepting applications.")
    if internship.application_deadline and internship.application_deadline < timezone.localdate():
        raise ApplicationWorkflowError("The application deadline has passed.")
    try:
        with transaction.atomic():
            application = Application.objects.create(
                student=student_profile,
                internship=internship,
                cover_letter=cover_letter,
                status="pending",
            )
            write_audit_log(
                user=student_profile.user,
                action="application_submitted",
                table_name="applications",
                record_id=application.pk,
                description="Student submitted an internship application.",
            )
            return application
    except IntegrityError as exc:
        raise ApplicationWorkflowError("An application already exists for this internship.") from exc


@transaction.atomic
def decide_application(*, application, coordinator_profile, decision, remarks=""):
    application = Application.objects.select_for_update().select_related(
        "student",
        "internship",
    ).get(pk=application.pk)
    if coordinator_profile.user.role != "coordinator":
        raise ApplicationWorkflowError("A coordinator account is required to review applications.")
    if (
        not coordinator_profile.staff_department
        or application.student.department != coordinator_profile.staff_department
    ):
        raise ApplicationWorkflowError("Application is outside the coordinator's department scope.")
    if application.status not in ("pending", "under_review"):
        raise ApplicationWorkflowError("This application is no longer awaiting review.")
    if decision not in ("approved", "rejected"):
        raise ApplicationWorkflowError("Decision must be approved or rejected.")
    application.status = decision
    application.reviewed_by = coordinator_profile
    application.reviewed_at = timezone.now()
    application.review_remarks = remarks or None
    application.save(
        update_fields=("status", "reviewed_by", "reviewed_at", "review_remarks")
    )
    write_audit_log(
        user=coordinator_profile.user,
        action="application_" + decision,
        table_name="applications",
        record_id=application.pk,
        description="Coordinator reviewed an application.",
    )
    Notification.objects.create(
        user=application.student.user,
        notification_type="application",
        title="Application decision",
        message=f"Your application for {application.internship.title} was {decision}.",
    )
    return application


@transaction.atomic
def withdraw_application(*, application):
    if application.status not in ("pending", "under_review"):
        raise ApplicationWorkflowError("This application can no longer be withdrawn.")
    application.status = "withdrawn"
    application.save(update_fields=("status",))
    return application
