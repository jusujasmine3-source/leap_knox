from django.db import IntegrityError, transaction
from apps.accounts.models import SupervisorProfile
from apps.accounts.services import write_audit_log
from apps.applications.models import Application
from .models import Placement


class PlacementWorkflowError(Exception):
    pass


@transaction.atomic
def create_placement(*, application, coordinator_profile, start_date, end_date):
    application = Application.objects.select_for_update().select_related(
        "student",
        "internship__organisation",
    ).get(pk=application.pk)
    if coordinator_profile.user.role != "coordinator":
        raise PlacementWorkflowError("A coordinator account is required to create placements.")
    if (
        not coordinator_profile.staff_department
        or application.student.department != coordinator_profile.staff_department
    ):
        raise PlacementWorkflowError("Application is outside the coordinator's department scope.")
    if application.status != "approved":
        raise PlacementWorkflowError("Only approved applications can be placed.")
    if end_date <= start_date:
        raise PlacementWorkflowError("Placement end date must be after its start date.")
    if Placement.objects.filter(application=application).exists():
        raise PlacementWorkflowError("A placement already exists for this application.")
    try:
        with transaction.atomic():
            placement = Placement.objects.create(
                application=application,
                student=application.student,
                organisation=application.internship.organisation,
                start_date=start_date,
                end_date=end_date,
                assigned_by=coordinator_profile,
            )
            write_audit_log(
                user=coordinator_profile.user,
                action="placement_created",
                table_name="placements",
                record_id=placement.pk,
                description="Coordinator created a placement.",
            )
            return placement
    except IntegrityError as exc:
        raise PlacementWorkflowError("A placement already exists for this application.") from exc


@transaction.atomic
def assign_supervisor(*, placement, supervisor_user, coordinator_profile):
    placement = Placement.objects.select_for_update().select_related(
        "student",
    ).get(pk=placement.pk)
    if coordinator_profile.user.role != "coordinator":
        raise PlacementWorkflowError("A coordinator account is required to assign supervisors.")
    if (
        not coordinator_profile.staff_department
        or placement.student.department != coordinator_profile.staff_department
    ):
        raise PlacementWorkflowError("Placement is outside the coordinator's department scope.")
    if (
        supervisor_user.role != "supervisor"
        or supervisor_user.account_status != "approved"
    ):
        raise PlacementWorkflowError("An approved supervisor account is required.")
    try:
        supervisor_profile = SupervisorProfile.objects.get(user=supervisor_user)
    except SupervisorProfile.DoesNotExist as exc:
        raise PlacementWorkflowError("Supervisor profile is not available.") from exc
    if supervisor_profile.staff_department != coordinator_profile.staff_department:
        raise PlacementWorkflowError("Supervisor is outside the coordinator's department scope.")
    placement.supervisor = supervisor_profile
    placement.assigned_by = coordinator_profile
    placement.save(update_fields=("supervisor", "assigned_by"))
    write_audit_log(
        user=coordinator_profile.user,
        action="placement_supervisor_assigned",
        table_name="placements",
        record_id=placement.pk,
        description="Coordinator assigned a supervisor to a placement.",
    )
    return placement
