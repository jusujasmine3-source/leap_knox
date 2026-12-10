from django.db import transaction
from django.utils import timezone
from apps.accounts.services import write_audit_log
from apps.placements.models import Placement
from .models import Evaluation, InternshipReport


class ReviewWorkflowError(Exception):
    pass


@transaction.atomic
def submit_report(*, placement, student_profile, report_title, report_type, report_content):
    placement = Placement.objects.select_for_update().get(pk=placement.pk)
    if placement.student_id != student_profile.pk:
        raise ReviewWorkflowError("Student does not own this placement.")
    if not report_type.strip():
        raise ReviewWorkflowError("Report type is required.")
    report = InternshipReport.objects.create(
        placement=placement,
        student=student_profile,
        report_title=report_title,
        report_type=report_type,
        report_content=report_content or None,
        status="submitted",
        submitted_at=timezone.now(),
    )
    write_audit_log(
        user=student_profile.user,
        action="report_submitted",
        table_name="reports",
        record_id=report.pk,
        description="Student submitted a report.",
    )
    return report


@transaction.atomic
def review_report(*, report, supervisor_profile, decision, feedback):
    report = InternshipReport.objects.select_for_update().select_related(
        "placement",
    ).get(pk=report.pk)
    if report.placement.supervisor_id != supervisor_profile.pk:
        raise ReviewWorkflowError("Supervisor is not assigned to this report's placement.")
    if report.status not in ("submitted", "under_review"):
        raise ReviewWorkflowError("This report is not awaiting review.")
    if decision not in ("approved", "revision_required"):
        raise ReviewWorkflowError("Decision must be approved or revision_required.")
    report.status = decision
    report.reviewed_by = supervisor_profile
    report.reviewed_at = timezone.now()
    report.supervisor_feedback = feedback or None
    report.save(
        update_fields=("status", "reviewed_by", "reviewed_at", "supervisor_feedback")
    )
    write_audit_log(
        user=supervisor_profile.user,
        action="report_" + decision,
        table_name="reports",
        record_id=report.pk,
        description="Supervisor reviewed a report.",
    )
    return report


@transaction.atomic
def save_evaluation(*, placement, supervisor_profile, evaluation_type,
                    performance_score, strengths, weaknesses, recommendations, comments):
    placement = Placement.objects.select_for_update().select_related("student").get(pk=placement.pk)
    if placement.supervisor_id != supervisor_profile.pk:
        raise ReviewWorkflowError("Supervisor is not assigned to this placement.")
    if performance_score is not None and not 0 <= performance_score <= 100:
        raise ReviewWorkflowError("Performance score must be between 0 and 100.")
    if not evaluation_type.strip():
        raise ReviewWorkflowError("Evaluation type is required.")
    evaluation = Evaluation.objects.create(
        placement=placement,
        student=placement.student,
        supervisor=supervisor_profile,
        evaluation_type=evaluation_type,
        performance_score=performance_score,
        strengths=strengths or None,
        weaknesses=weaknesses or None,
        recommendations=recommendations or None,
        comments=comments or None,
        status="completed",
    )
    write_audit_log(
        user=supervisor_profile.user,
        action="evaluation_created",
        table_name="evaluations",
        record_id=evaluation.pk,
        description="Supervisor created an evaluation.",
    )
    return evaluation


@transaction.atomic
def update_evaluation(*, evaluation, **changes):
    evaluation = Evaluation.objects.select_for_update().select_related("placement").get(pk=evaluation.pk)
    if evaluation.placement.supervisor_id != evaluation.supervisor_id:
        raise ReviewWorkflowError("Evaluation supervisor is no longer assigned to the placement.")
    allowed_fields = {
        "evaluation_type",
        "performance_score",
        "strengths",
        "weaknesses",
        "recommendations",
        "comments",
    }
    if not changes or changes.keys() - allowed_fields:
        raise ReviewWorkflowError("No valid evaluation fields were provided.")
    if "performance_score" in changes:
        score = changes["performance_score"]
        if score is not None and not 0 <= score <= 100:
            raise ReviewWorkflowError("Performance score must be between 0 and 100.")
    if "evaluation_type" in changes and not changes["evaluation_type"].strip():
        raise ReviewWorkflowError("Evaluation type is required.")
    for field, value in changes.items():
        setattr(evaluation, field, value)
    evaluation.status = "completed"
    evaluation.evaluated_at = timezone.now()
    evaluation.save(update_fields=tuple(changes) + ("status", "evaluated_at"))
    write_audit_log(
        user=evaluation.supervisor.user,
        action="evaluation_updated",
        table_name="evaluations",
        record_id=evaluation.pk,
        description="Supervisor updated an evaluation.",
    )
    return evaluation
