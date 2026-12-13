from smtplib import SMTPException
from datetime import timedelta
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.core.mail import send_mail
from django.db import ProgrammingError, transaction, models
from django.utils import timezone
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.utils.crypto import constant_time_compare
from apps.administration.models import AuditLog, CoordinatorPermission, Permission
from .models import StudentProfile, User


class AccountStateError(Exception):
    pass


class EmailDeliveryUnavailable(Exception):
    pass


def write_audit_log(*, user, action, table_name=None, record_id=None, description=None):
    return AuditLog.objects.create(
        user=user,
        action=action,
        table_name=table_name,
        record_id=record_id,
        description=description,
    )


def touch_user_updated_at(user):
    current_time = timezone.now()
    if user.updated_at and current_time <= user.updated_at:
        current_time = user.updated_at + timedelta(microseconds=1)
    user.updated_at = current_time


@transaction.atomic
def register_student(*, email, password, full_name, student_id, programme, department=None,
                     year_of_study=None, academic_level=None):
    user = User.objects.create_user(
        email=email,
        password=password,
        full_name=full_name,
        role="student",
        account_status="pending",
    )
    StudentProfile.objects.create(
        user=user,
        student_id=student_id,
        programme=programme,
        department=department or None,
        year_of_study=year_of_study,
        academic_level=academic_level,
    )
    return user


@transaction.atomic
def decide_account(*, user, coordinator_profile, decision, remarks=None):
    user = User.objects.select_for_update().get(pk=user.pk)
    if coordinator_profile.user.role != "coordinator":
        raise AccountStateError("An active coordinator account is required.")
    try:
        student_department = user.student_profile.department
    except StudentProfile.DoesNotExist as exc:
        raise AccountStateError("Student profile is not available.") from exc
    if not coordinator_profile.staff_department or student_department != coordinator_profile.staff_department:
        raise AccountStateError("Student account is outside the coordinator's department scope.")
    if user.role != "student" or user.account_status != "pending":
        raise AccountStateError("Only pending student accounts can be reviewed.")
    if decision not in ("approved", "rejected"):
        raise AccountStateError("Decision must be approved or rejected.")

    # Check granular permission. Fail closed with an actionable message when
    # the permission tables have not been installed yet (they are proposed in
    # docs/database/COORDINATOR_PERMISSION_MIGRATION.sql and must be applied
    # by the database owner); never bypass the check in that case.
    required_permission = "approve_students" if decision == "approved" else "reject_students"
    try:
        with transaction.atomic():
            has_permission = CoordinatorPermission.objects.filter(
                coordinator=coordinator_profile,
                permission__code=required_permission,
            ).filter(
                models.Q(department=student_department) | models.Q(department__isnull=True)
            ).exists()
    except ProgrammingError as exc:
        raise AccountStateError(
            "Coordinator permissions are not installed in this database yet. "
            "Apply docs/database/COORDINATOR_PERMISSION_MIGRATION.sql and grant "
            "the required permission before reviewing student accounts."
        ) from exc

    if not has_permission:
        raise AccountStateError(f"Coordinator does not have permission to {decision} students in this department.")

    user.account_status = decision
    touch_user_updated_at(user)
    user.save(update_fields=("account_status", "updated_at"))
    from apps.administration.models import AccountApproval

    approval = AccountApproval.objects.create(
        user=user,
        coordinator=coordinator_profile,
        decision=decision,
        remarks=remarks or None,
    )
    AuditLog.objects.create(
        user=coordinator_profile.user,
        action="account_" + decision,
        table_name="users",
        record_id=user.pk,
        description="Coordinator reviewed a student account.",
    )
    return approval


class AccountPasswordTokenGenerator(PasswordResetTokenGenerator):
    def _make_hash_value(self, user, timestamp):
        return super()._make_hash_value(user, timestamp) + str(user.updated_at)


password_token_generator = AccountPasswordTokenGenerator()


def send_password_reset(user):
    if not getattr(settings, "EMAIL_HOST", "") or not getattr(settings, "DEFAULT_FROM_EMAIL", ""):
        raise EmailDeliveryUnavailable("Password reset email delivery is not configured.")
    uid = urlsafe_base64_encode(str(user.pk).encode())
    token = password_token_generator.make_token(user)
    url = settings.PASSWORD_RESET_URL
    if not url:
        raise EmailDeliveryUnavailable("Password reset URL is not configured.")
    link = url.format(uid=uid, token=token)
    try:
        sent = send_mail(
            subject="Digital LEAP password reset",
            message=f"Use this link to reset your password: {link}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )
    except (OSError, SMTPException) as exc:
        raise EmailDeliveryUnavailable("Password reset email could not be sent.") from exc
    if sent != 1:
        raise EmailDeliveryUnavailable("Password reset email could not be sent.")


@transaction.atomic
def reset_password(*, uid, token, new_password):
    try:
        user_id = force_str(urlsafe_base64_decode(uid))
        user = User.objects.get(pk=user_id)
    except (ValueError, TypeError, User.DoesNotExist):
        raise AccountStateError("The password reset link is invalid or expired.")
    if not password_token_generator.check_token(user, token):
        raise AccountStateError("The password reset link is invalid or expired.")
    user.set_password(new_password)
    touch_user_updated_at(user)
    user.save(update_fields=("password", "updated_at"))
    return user


def activate_account(*, uid, token):
    raise ImproperlyConfigured(
        "Email activation cannot be represented by the existing schema without bypassing coordinator approval."
    )
