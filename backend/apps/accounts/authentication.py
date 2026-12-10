from datetime import timezone
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import check_password, identify_hasher
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication


class EmailPasswordBackend:
    def authenticate(self, request, username=None, password=None, email=None, **kwargs):
        identifier = (email or username or "").strip().lower()
        if not identifier or not password:
            return None
        user_model = get_user_model()
        try:
            user = user_model.objects.get(email__iexact=identifier)
        except user_model.DoesNotExist:
            user_model().set_password(password)
            return None
        if not user.password:
            return None
        try:
            identify_hasher(user.password)
        except ValueError:
            return None
        return user if check_password(password, user.password) else None

    def get_user(self, user_id):
        user_model = get_user_model()
        try:
            return user_model.objects.get(pk=user_id)
        except user_model.DoesNotExist:
            return None


class CookieJWTAuthentication(JWTAuthentication):
    cookie_name = "leap_access"

    def authenticate(self, request):
        header = self.get_header(request)
        if header is not None:
            return super().authenticate(request)
        raw_token = request.COOKIES.get(self.cookie_name)
        if not raw_token:
            return None
        SessionAuthentication().enforce_csrf(request)
        try:
            validated_token = self.get_validated_token(raw_token.encode())
        except AuthenticationFailed:
            raise
        return self.get_user(validated_token), validated_token

    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if not user.is_active:
            raise AuthenticationFailed("This account is not approved for access.")
        token_version = validated_token.get("auth_version")
        current_version = (
            user.updated_at.astimezone(timezone.utc).isoformat(timespec="microseconds")
            if user.updated_at
            else ""
        )
        if token_version != current_version:
            raise AuthenticationFailed("Authentication session has expired.")
        return user
