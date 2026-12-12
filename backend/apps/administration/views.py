from django.db import transaction
from django.utils import timezone
from rest_framework import serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, NotFound
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.models import User, CoordinatorProfile, SupervisorProfile
from apps.accounts.serializers import UserSerializer
from apps.accounts.services import touch_user_updated_at, write_audit_log
from .models import AuditLog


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
        with transaction.atomic():
            target = User.objects.select_for_update().get(pk=target.pk)
            target.account_status = serializer.validated_data["account_status"]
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
        department = serializer.validated_data.get("department") or None

        # Generate a unique coordinator_id in the reserved range.
        max_id = (
            CoordinatorProfile.objects.all()
            .order_by("-coordinator_id")
            .values_list("coordinator_id", flat=True)
            .first()
        )
        coordinator_id = (max_id or 905009999) + 1
        if coordinator_id > 905019999:
            raise PermissionDenied("Coordinator ID range is exhausted.")

        with transaction.atomic():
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
