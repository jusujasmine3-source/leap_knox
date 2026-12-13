from django.db import connection, transaction
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.utils import timezone
from rest_framework import permissions, serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, NotFound
from rest_framework.authentication import SessionAuthentication
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.models import User, CoordinatorProfile, SupervisorProfile
from apps.accounts.serializers import UserSerializer
from apps.accounts.services import touch_user_updated_at, write_audit_log
from .models import AuditLog, CoordinatorPermission, Permission

# Fixed advisory-lock key used to serialize concurrent initial-administrator
# provisioning attempts. It is arbitrary but stable across deploys so that all
# application instances contend on the same lock.
_INITIAL_ADMIN_PROVISION_LOCK_KEY = 2026000101
_COORDINATOR_PROVISION_LOCK_KEY = 2026000102


def _enforce_cookie_csrf(request):
    SessionAuthentication().enforce_csrf(request)


class AccountStatusSerializer(serializers.Serializer):
    account_status = serializers.ChoiceField(
        choices=("pending", "approved", "rejected", "suspended")
    )


class AdminUserViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    filterset_fields = ("role", "account_status")
    search_fields = ("email", "full_name")

    def get_queryset(self):
        user = self.request.user
        if user.role != "admin" or not user.is_active:
            raise PermissionDenied("Administrator access is required.")
        return super().get_queryset()

    @action(detail=True, methods=("post",), url_path="set-account-status")
    def set_account_status(self, request, pk=None):
        serializer = AccountStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        target = self.get_object()
        if target.pk == request.user.pk:
            raise PermissionDenied("Administrators cannot change their own account status.")
        new_status = serializer.validated_data["account_status"]
        if (
            target.role == "student"
            and target.account_status == "pending"
            and new_status == "approved"
        ):
            raise PermissionDenied(
                "Pending student accounts must be approved by their department "
                "coordinator through the account-approval workflow."
            )
        with transaction.atomic():
            target = User.objects.select_for_update().get(pk=target.pk)
            target.account_status = new_status
            touch_user_updated_at(target)
            target.save(update_fields=("account_status", "updated_at"))
            write_audit_log(
                user=request.user,
                action="account_status_changed",
                table_name="users",
                record_id=target.pk,
                description="Administrator changed an account status.",
            )
        return Response(UserSerializer(target).data)


class CoordinatorProvisionSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    full_name = serializers.CharField(max_length=255)
    department = serializers.CharField(max_length=255, required=False, allow_blank=True)
    staff_department = serializers.CharField(max_length=255, required=False, allow_blank=True)

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_password(self, value):
        from django.contrib.auth.password_validation import validate_password
        validate_password(value, user=User(email=self.initial_data.get("email", "")))
        return value


class CoordinatorProvisionView(APIView):
    """Create a new LEAP coordinator account (administrator only)."""

    def post(self, request):
        if request.user.role != "admin" or not request.user.is_active:
            raise PermissionDenied("Administrator access is required.")
        serializer = CoordinatorProvisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]
        password = serializer.validated_data["password"]
        full_name = serializer.validated_data["full_name"].strip()
        department = (
            serializer.validated_data.get("department")
            or serializer.validated_data.get("staff_department")
            or None
        )

        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT pg_advisory_xact_lock(%s)",
                    [_COORDINATOR_PROVISION_LOCK_KEY],
                )
            max_id = (
                CoordinatorProfile.objects.all()
                .order_by("-coordinator_id")
                .values_list("coordinator_id", flat=True)
                .first()
            )
            coordinator_id = (max_id or 905009999) + 1
            if coordinator_id > 905019999:
                raise PermissionDenied("Coordinator ID range is exhausted.")
            user = User.objects.create_user(
                email=email,
                password=password,
                full_name=full_name,
                role="coordinator",
                account_status="approved",
            )
            touch_user_updated_at(user)
            user.save(update_fields=("updated_at",))
            CoordinatorProfile.objects.create(
                user=user,
                coordinator_id=coordinator_id,
                staff_department=department,
            )
            write_audit_log(
                user=request.user,
                action="coordinator_provisioned",
                table_name="users",
                record_id=user.pk,
                description="Administrator provisioned a new LEAP coordinator account.",
            )

        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class AdminSupervisorViewSet(viewsets.ReadOnlyModelViewSet):
    """List academic supervisors (administrator only)."""

    queryset = (
        User.objects.filter(role="supervisor")
        .select_related("supervisor_profile")
        .order_by("full_name")
    )
    serializer_class = UserSerializer
    search_fields = ("email", "full_name")

    def get_queryset(self):
        user = self.request.user
        if user.role != "admin" or not user.is_active:
            raise PermissionDenied("Administrator access is required.")
        return super().get_queryset()


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.SerializerMethodField()
    actor_role = serializers.SerializerMethodField()

    class Meta:
        model = AuditLog
        fields = (
            "id", "actor_email", "actor_role", "action", "table_name",
            "record_id", "description", "created_at",
        )
        read_only_fields = fields

    def get_actor_email(self, obj):
        return obj.user.email if obj.user else None

    def get_actor_role(self, obj):
        return obj.user.role if obj.user else None


class AdminAuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """View audit logs (administrator only)."""

    queryset = AuditLog.objects.select_related("user").order_by("-created_at")
    serializer_class = AuditLogSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role != "admin" or not user.is_active:
            raise PermissionDenied("Administrator access is required.")
        return super().get_queryset()


class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = ("code", "name", "description")
        read_only_fields = fields


class PermissionViewSet(viewsets.ReadOnlyModelViewSet):
    """List available permissions (administrator only)."""

    queryset = Permission.objects.all().order_by("code")
    serializer_class = PermissionSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role != "admin" or not user.is_active:
            raise PermissionDenied("Administrator access is required.")
        return super().get_queryset()


class CoordinatorPermissionSerializer(serializers.ModelSerializer):
    permission_code = serializers.CharField(source="permission.code", read_only=True)
    permission_name = serializers.CharField(source="permission.name", read_only=True)
    coordinator_email = serializers.CharField(source="coordinator.user.email", read_only=True)
    granted_by_email = serializers.CharField(source="granted_by.email", read_only=True)

    class Meta:
        model = CoordinatorPermission
        fields = (
            "id", "coordinator", "coordinator_email", "permission", "permission_code",
            "permission_name", "department", "granted_at", "granted_by", "granted_by_email",
        )
        read_only_fields = fields


class CoordinatorPermissionCreateSerializer(serializers.Serializer):
    coordinator_id = serializers.IntegerField(min_value=1)
    permission_code = serializers.CharField()
    department = serializers.CharField(max_length=255, required=False, allow_blank=True, allow_null=True)

    def validate_coordinator_id(self, value):
        if not CoordinatorProfile.objects.filter(pk=value).exists():
            raise serializers.ValidationError("Coordinator not found.")
        return value

    def validate_permission_code(self, value):
        if not Permission.objects.filter(code=value).exists():
            raise serializers.ValidationError("Permission not found.")
        return value


class CoordinatorPermissionUpdateSerializer(serializers.Serializer):
    department = serializers.CharField(
        max_length=255, required=False, allow_blank=True, allow_null=True
    )


class CoordinatorPermissionViewSet(viewsets.ModelViewSet):
    """Manage coordinator permission assignments (administrator only)."""

    queryset = CoordinatorPermission.objects.select_related(
        "coordinator", "coordinator__user", "permission", "granted_by"
    ).order_by("-granted_at")
    serializer_class = CoordinatorPermissionSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role != "admin" or not user.is_active:
            raise PermissionDenied("Administrator access is required.")
        return super().get_queryset()

    def get_serializer_class(self):
        if self.action == "create":
            return CoordinatorPermissionCreateSerializer
        if self.action in ("update", "partial_update"):
            return CoordinatorPermissionUpdateSerializer
        return CoordinatorPermissionSerializer

    def perform_create(self, serializer):
        with transaction.atomic():
            coordinator = CoordinatorProfile.objects.get(pk=serializer.validated_data["coordinator_id"])
            permission = Permission.objects.get(code=serializer.validated_data["permission_code"])
            department = serializer.validated_data.get("department") or None
            instance = CoordinatorPermission.objects.create(
                coordinator=coordinator,
                permission=permission,
                department=department,
                granted_by=self.request.user,
            )
            write_audit_log(
                user=self.request.user,
                action="coordinator_permission_granted",
                table_name="coordinator_permissions",
                record_id=instance.pk,
                description=f"Granted permission '{permission.code}' to coordinator {coordinator.user.email}" + (f" for department '{department}'" if department else ""),
            )
            self._created_instance = instance

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(
            CoordinatorPermissionSerializer(self._created_instance).data,
            status=status.HTTP_201_CREATED,
        )

    def perform_update(self, serializer):
        with transaction.atomic():
            instance = serializer.instance
            if "department" in serializer.validated_data:
                department = serializer.validated_data["department"]
                instance.department = department or None
                instance.save(update_fields=("department",))
            write_audit_log(
                user=self.request.user,
                action="coordinator_permission_updated",
                table_name="coordinator_permissions",
                record_id=instance.pk,
                description=f"Updated permission assignment for coordinator {instance.coordinator.user.email}",
            )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(CoordinatorPermissionSerializer(instance).data)

    def partial_update(self, request, *args, **kwargs):
        kwargs["partial"] = True
        return self.update(request, *args, **kwargs)

    def perform_destroy(self, instance):
        with transaction.atomic():
            coordinator_email = instance.coordinator.user.email
            permission_code = instance.permission.code
            department = instance.department
            instance.delete()
            write_audit_log(
                user=self.request.user,
                action="coordinator_permission_revoked",
                table_name="coordinator_permissions",
                record_id=instance.pk,
                description=f"Revoked permission '{permission_code}' from coordinator {coordinator_email}" + (f" for department '{department}'" if department else ""),
            )


class SetupStatusSerializer(serializers.Serializer):
    admin_exists = serializers.BooleanField()
    setup_available = serializers.BooleanField()


class SetupStatusView(APIView):
    """Report whether an initial Lead Administrator has been provisioned.

    Public and read-only. Exposes only a boolean so the frontend can decide
    whether to show the first-time administrator setup interface. No user
    records or credentials are revealed.
    """

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        admin_exists = User.objects.filter(role="admin").exists()
        return Response(
            {
                "adminExists": admin_exists,
                "setupAvailable": not admin_exists,
            }
        )


class InitialAdminProvisionSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=255, required=True)
    email = serializers.EmailField(max_length=254, required=True)
    password = serializers.CharField(write_only=True, trim_whitespace=False, required=True)
    confirm_password = serializers.CharField(write_only=True, required=True)

    def validate_full_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Full name is required.")
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_password(self, value):
        validate_password(value, user=User(email=self.initial_data.get("email", "")))
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match."}
            )
        return attrs


class ProvisionInitialAdminView(APIView):
    """Create the initial Lead Administrator account. One-time only.

    Security contract:
    - Open to unauthenticated callers only while no administrator exists.
    - Rejects once an administrator already exists (backend-enforced, not
      merely frontend-hidden).
    - Serializes concurrent provisioning attempts with a PostgreSQL
      transaction-level advisory lock so two simultaneous requests cannot
      both create an administrator.
    - Validates password strength through Django's password validators.
    - Never returns the password or any credential in the response.
    - Requires the database `users_role_check` constraint to permit the
      `admin` role (see docs/database/ADMIN_ROLE_CONSTRAINT_MIGRATION.sql).
    """

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        _enforce_cookie_csrf(request)
        serializer = InitialAdminProvisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        full_name = serializer.validated_data["full_name"]
        email = serializer.validated_data["email"]
        password = serializer.validated_data["password"]

        try:
            with transaction.atomic():
                # Serialize all concurrent provisioning attempts on a single
                # transaction-level advisory lock. The lock is released
                # automatically when the transaction commits or rolls back.
                with connection.cursor() as cursor:
                    cursor.execute(
                        "SELECT pg_advisory_xact_lock(%s)",
                        [_INITIAL_ADMIN_PROVISION_LOCK_KEY],
                    )

                # Backend-enforced one-time guard: refuse once an
                # administrator exists, even under concurrent requests.
                if User.objects.filter(role="admin").exists():
                    raise PermissionDenied(
                        "The initial administrator has already been "
                        "provisioned. Initial administrator registration is "
                        "closed."
                    )

                user = User.objects.create_user(
                    email=email,
                    password=password,
                    full_name=full_name,
                    role="admin",
                    account_status="approved",
                )
                touch_user_updated_at(user)
                user.save(update_fields=("updated_at",))

                AuditLog.objects.create(
                    user=user,
                    action="admin_provisioned",
                    table_name="users",
                    record_id=user.pk,
                    description=(
                        "Initial Lead Administrator account provisioned "
                        "through first-time setup."
                    ),
                )
        except IntegrityError as exc:
            # The database check constraint (users_role_check) rejects the
            # admin role until the approved schema migration is applied.
            raise PermissionDenied(
                "Administrator provisioning is blocked by the database role "
                "constraint. The users_role_check constraint must be expanded "
                "to permit the admin role before the initial administrator "
                "can be created. See "
                "docs/database/ADMIN_ROLE_CONSTRAINT_MIGRATION.sql."
            ) from exc

        return Response(
            {
                "ok": True,
                "detail": (
                    "Initial Lead Administrator account created successfully."
                ),
            },
            status=status.HTTP_201_CREATED,
        )
