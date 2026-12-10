from django.db import transaction
from django.utils import timezone
from rest_framework import serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from apps.accounts.models import User
from apps.accounts.serializers import UserSerializer
from apps.accounts.services import touch_user_updated_at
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
            AuditLog.objects.create(
                user=request.user,
                action="account_status_changed",
                table_name="users",
                record_id=target.pk,
                description="Administrator changed an account status.",
            )
        return Response(UserSerializer(target).data)
