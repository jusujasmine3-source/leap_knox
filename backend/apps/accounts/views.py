from datetime import datetime, timezone as datetime_timezone
from django.conf import settings
from django.contrib.auth import authenticate
from django.db import ProgrammingError, transaction, models
from django.middleware.csrf import get_token
from rest_framework import generics, permissions, serializers, status, viewsets
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import AuthenticationFailed, NotFound, PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken, TokenError
from .authentication import CookieJWTAuthentication
from .models import StudentProfile, User
from .serializers import AccountApprovalSerializer, RegisterSerializer, UserSerializer
from .services import (
    AccountStateError,
    EmailDeliveryUnavailable,
    decide_account,
    register_student,
    reset_password,
    send_password_reset,
    touch_user_updated_at,
    write_audit_log,
)
from apps.administration.models import CoordinatorPermission


def _auth_version(user):
    if not user.updated_at:
        return ""
    return user.updated_at.astimezone(datetime_timezone.utc).isoformat(timespec="microseconds")


def _new_token_pair(user):
    refresh = RefreshToken()
    refresh[api_settings.USER_ID_CLAIM] = str(user.pk)
    refresh["auth_version"] = _auth_version(user)
    access = refresh.access_token
    expires_at = datetime.fromtimestamp(
        access["exp"], tz=datetime_timezone.utc
    ).isoformat()
    return str(access), str(refresh), expires_at


def _set_auth_cookies(response, request, access, refresh):
    secure = settings.SESSION_COOKIE_SECURE
    same_site = settings.SESSION_COOKIE_SAMESITE
    response.set_cookie(
        "leap_access",
        access,
        httponly=True,
        secure=secure,
        samesite=same_site,
        path="/",
        max_age=int(settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"].total_seconds()),
    )
    response.set_cookie(
        "leap_refresh",
        refresh,
        httponly=True,
        secure=secure,
        samesite=same_site,
        path="/api/v1/auth/",
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
    )
    get_token(request._request)


def _clear_auth_cookies(response):
    response.delete_cookie(
        "leap_access",
        path="/",
        samesite=settings.SESSION_COOKIE_SAMESITE,
    )
    response.delete_cookie(
        "leap_refresh",
        path="/api/v1/auth/",
        samesite=settings.SESSION_COOKIE_SAMESITE,
    )


def _enforce_cookie_csrf(request):
    SessionAuthentication().enforce_csrf(request)


def _pending_session_payload(user):
    return {
        "user": UserSerializer(user).data,
        "authenticated": False,
        "detail": "Account registration is pending coordinator approval.",
    }


class CSRFTokenView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({"csrfToken": get_token(request._request)})


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        _enforce_cookie_csrf(request)
        email = str(request.data.get("email", "")).strip().lower()
        password = request.data.get("password", "")
        user = authenticate(request, username=email, password=password)
        if user is None:
            raise AuthenticationFailed("Invalid email or password.")
        if user.account_status != "approved":
            raise PermissionDenied("This account is not approved for access.")
        write_audit_log(
            user=user,
            action="login",
            table_name="users",
            record_id=user.pk,
            description="User authenticated successfully.",
        )
        access, refresh, expires_at = _new_token_pair(user)
        response = Response({"user": UserSerializer(user).data, "expiresAt": expires_at})
        _set_auth_cookies(response, request, access, refresh)
        return response


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(_pending_session_payload(user), status=status.HTTP_201_CREATED)


class CurrentUserView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class LogoutView(APIView):
    def post(self, request):
        with transaction.atomic():
            user = User.objects.select_for_update().get(pk=request.user.pk)
            touch_user_updated_at(user)
            user.save(update_fields=("updated_at",))
            write_audit_log(
                user=user,
                action="logout",
                table_name="users",
                record_id=user.pk,
                description="User logged out.",
            )
        response = Response({"ok": True})
        _clear_auth_cookies(response)
        return response


class RefreshView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        _enforce_cookie_csrf(request)
        raw_refresh = request.COOKIES.get("leap_refresh")
        if not raw_refresh:
            raise AuthenticationFailed("Refresh session is missing or expired.")
        try:
            token = RefreshToken(raw_refresh)
        except TokenError as exc:
            raise AuthenticationFailed("Refresh session is missing or expired.") from exc
        with transaction.atomic():
            user = CookieJWTAuthentication().get_user(token)
            user = User.objects.select_for_update().get(pk=user.pk)
            if user.account_status != "approved":
                raise AuthenticationFailed("This account is not approved for access.")
            if token.get("auth_version") != _auth_version(user):
                raise AuthenticationFailed("Refresh session is missing or expired.")
            touch_user_updated_at(user)
            user.save(update_fields=("updated_at",))
            access, refresh, expires_at = _new_token_pair(user)
        response = Response({"user": UserSerializer(user).data, "expiresAt": expires_at})
        _set_auth_cookies(response, request, access, refresh)
        return response


class PasswordResetView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        if not settings.EMAIL_HOST or not settings.DEFAULT_FROM_EMAIL:
            return Response(
                {"detail": "Password reset email delivery is not configured.", "code": "email_unavailable"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        user = User.objects.filter(email__iexact=email).first()
        if user:
            try:
                send_password_reset(user)
            except EmailDeliveryUnavailable as exc:
                return Response(
                    {"detail": str(exc), "code": "email_unavailable"},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )
        return Response(
            {"detail": "If the account exists, password reset instructions have been sent."},
            status=status.HTTP_202_ACCEPTED,
        )


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        from django.contrib.auth.password_validation import validate_password

        validate_password(serializer.validated_data["password"])
        try:
            data = dict(serializer.validated_data)
            new_password = data.pop("password")
            reset_password(
                uid=data["uid"],
                token=data["token"],
                new_password=new_password,
            )
        except AccountStateError as exc:
            raise AuthenticationFailed(str(exc)) from exc
        return Response({"ok": True})


class ActivateView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        return Response(
            {
                "detail": (
                    "Email activation is unavailable because the existing schema "
                    "has no email-verification state."
                ),
                "code": "activation_unavailable",
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )


class StudentProfileUpdateSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=255, required=False)
    phone = serializers.CharField(max_length=255, required=False, allow_blank=True, allow_null=True)
    programme = serializers.CharField(max_length=255, required=False)
    # department is intentionally NOT editable by the student: it is an
    # authorization-relevant field that only the coordinator/administrator
    # may change through the account-approval and user-management workflows.
    year_of_study = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    academic_level = serializers.CharField(max_length=255, required=False, allow_blank=True, allow_null=True)


class StudentViewSet(viewsets.ModelViewSet):
    queryset = User.objects.filter(role="student").select_related("student_profile")
    serializer_class = UserSerializer
    http_method_names = ("get", "patch", "head", "options")

    def get_queryset(self):
        user = self.request.user
        queryset = super().get_queryset()
        if user.role == "student":
            return queryset.filter(pk=user.pk)
        if user.role == "coordinator":
            profile = getattr(user, "coordinator_profile", None)
            if not profile or not profile.staff_department:
                return queryset.none()
            return queryset.filter(student_profile__department=profile.staff_department)
        if user.role == "supervisor":
            profile = getattr(user, "supervisor_profile", None)
            if not profile:
                return queryset.none()
            return queryset.filter(student_profile__placements__supervisor=profile).distinct()
        if user.role == "admin" and user.is_active:
            return queryset
        return queryset.none()

    def partial_update(self, request, *args, **kwargs):
        student = self.get_object()
        if request.user.role != "student" or request.user.pk != student.pk:
            raise PermissionDenied("Students may update only their own profile.")
        serializer = StudentProfileUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        values = serializer.validated_data
        with transaction.atomic():
            user_fields = []
            if "full_name" in values:
                student.full_name = values["full_name"].strip()
                user_fields.append("full_name")
            if "phone" in values:
                student.phone = values["phone"]
                user_fields.append("phone")
            if user_fields:
                touch_user_updated_at(student)
                user_fields.append("updated_at")
                student.save(update_fields=tuple(user_fields))
            profile_fields = {
                key: value for key, value in values.items()
                if key in {"programme", "year_of_study", "academic_level"}
            }
            if profile_fields:
                profile = student.student_profile
                for key, value in profile_fields.items():
                    if key == "academic_level" and value == "":
                        value = None
                    setattr(profile, key, value)
                profile.save(update_fields=tuple(profile_fields))
        return Response(UserSerializer(student).data)


class SupervisorViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = User.objects.filter(
        role="supervisor",
        account_status="approved",
    ).select_related("supervisor_profile")
    serializer_class = UserSerializer
    http_method_names = ("get", "head", "options")

    def get_queryset(self):
        user = self.request.user
        queryset = super().get_queryset()
        if user.role == "coordinator":
            profile = getattr(user, "coordinator_profile", None)
            if not profile or not profile.staff_department:
                return queryset.none()
            return queryset.filter(
                supervisor_profile__staff_department=profile.staff_department,
            )
        if user.role == "supervisor":
            return queryset.filter(pk=user.pk)
        return queryset.none()


class AccountApprovalView(APIView):
    def get(self, request):
        if request.user.role != "coordinator":
            raise PermissionDenied("Only coordinators can review student accounts.")
        coordinator = getattr(request.user, "coordinator_profile", None)
        if not coordinator or not coordinator.staff_department:
            raise PermissionDenied("Coordinator department scope is not configured.")

        try:
            has_view_permission = CoordinatorPermission.objects.filter(
                coordinator=coordinator,
                permission__code="view_pending_students",
            ).filter(
                models.Q(department=coordinator.staff_department) | models.Q(department__isnull=True)
            ).exists()
        except ProgrammingError as exc:
            raise PermissionDenied(
                "Coordinator permissions are not installed in this database yet. "
                "Apply docs/database/COORDINATOR_PERMISSION_MIGRATION.sql and grant "
                "the view_pending_students permission before reviewing student accounts."
            ) from exc

        if not has_view_permission:
            raise PermissionDenied("You do not have permission to view pending student accounts.")

        pending = User.objects.filter(
            role="student",
            account_status="pending",
            student_profile__department=coordinator.staff_department,
        ).select_related("student_profile")
        return Response(UserSerializer(pending, many=True).data)

    def post(self, request):
        if request.user.role != "coordinator":
            raise PermissionDenied("Only coordinators can review student accounts.")
        serializer = AccountApprovalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        coordinator = getattr(request.user, "coordinator_profile", None)
        if not coordinator or not coordinator.staff_department:
            raise PermissionDenied("Coordinator department scope is not configured.")
        try:
            student = User.objects.select_related("student_profile").get(
                pk=serializer.validated_data["user_id"],
                role="student",
                account_status="pending",
                student_profile__department=coordinator.staff_department,
            )
        except User.DoesNotExist as exc:
            raise NotFound("Pending student account was not found in your department.") from exc
        try:
            approval = decide_account(
                user=student,
                coordinator_profile=coordinator,
                decision=serializer.validated_data["decision"],
                remarks=serializer.validated_data.get("remarks"),
            )
        except AccountStateError as exc:
            raise PermissionDenied(str(exc)) from exc
        return Response(
            {
                "id": str(approval.pk),
                "userId": str(student.pk),
                "decision": approval.decision,
                "reviewedAt": approval.reviewed_at,
            },
            status=status.HTTP_201_CREATED,
        )
