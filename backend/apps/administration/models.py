from django.db import models
from django.db.models import Q, Value
from django.db.models.functions import Now
from apps.accounts.models import CoordinatorProfile, User


class Permission(models.Model):
    """Defines available permissions for coordinators."""
    code = models.TextField(primary_key=True)
    name = models.TextField()
    description = models.TextField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "permissions"


class CoordinatorPermission(models.Model):
    """Maps coordinators to permissions with department scope."""
    id = models.BigAutoField(primary_key=True)
    coordinator = models.ForeignKey(
        CoordinatorProfile,
        db_column="coordinator_id",
        on_delete=models.DO_NOTHING,
        related_name="permissions",
    )
    permission = models.ForeignKey(
        Permission,
        db_column="permission_code",
        on_delete=models.DO_NOTHING,
        related_name="coordinator_assignments",
    )
    department = models.TextField(null=True, blank=True)
    granted_at = models.DateTimeField(null=True, db_default=Now())
    granted_by = models.ForeignKey(
        User,
        db_column="granted_by_id",
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name="granted_coordinator_permissions",
    )

    class Meta:
        managed = False
        db_table = "coordinator_permissions"
        constraints = [
            models.UniqueConstraint(
                fields=("coordinator", "permission", "department"),
                name="coordinator_permissions_unique",
            ),
        ]


class AccountApproval(models.Model):
    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(
        User,
        db_column="user_id",
        on_delete=models.DO_NOTHING,
        related_name="account_approvals",
    )
    coordinator = models.ForeignKey(
        CoordinatorProfile,
        db_column="coordinator_id",
        on_delete=models.DO_NOTHING,
        related_name="account_approvals",
    )
    decision = models.TextField(choices=(("approved", "Approved"), ("rejected", "Rejected")))
    remarks = models.TextField(null=True, blank=True)
    reviewed_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "account_approvals"
        constraints = [
            models.CheckConstraint(
                condition=Q(decision__in=("approved", "rejected")),
                name="account_approvals_decision_check",
            ),
        ]


class AuditLog(models.Model):
    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(
        User,
        db_column="user_id",
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name="audit_logs",
    )
    action = models.TextField()
    table_name = models.TextField(null=True, blank=True)
    record_id = models.BigIntegerField(null=True, blank=True)
    description = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "audit_logs"
