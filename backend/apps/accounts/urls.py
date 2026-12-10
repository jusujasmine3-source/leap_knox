from django.urls import path, include
from rest_framework import routers
from .views import (
    ActivateView,
    AccountApprovalView,
    CSRFTokenView,
    CurrentUserView,
    LoginView,
    LogoutView,
    PasswordResetConfirmView,
    PasswordResetView,
    RefreshView,
    RegisterView,
    StudentViewSet,
    SupervisorViewSet,
)

router = routers.DefaultRouter()
router.register("students", StudentViewSet)
router.register("supervisors", SupervisorViewSet, basename="supervisor")

urlpatterns = [
    path("auth/csrf/", CSRFTokenView.as_view()),
    path("auth/login/", LoginView.as_view()),
    path("auth/register/", RegisterView.as_view()),
    path("auth/me/", CurrentUserView.as_view()),
    path("auth/logout/", LogoutView.as_view()),
    path("auth/password-reset/", PasswordResetView.as_view()),
    path("auth/password-reset/confirm/", PasswordResetConfirmView.as_view()),
    path("auth/activate/", ActivateView.as_view()),
    path("auth/refresh/", RefreshView.as_view()),
    path("account-approvals/", AccountApprovalView.as_view()),
    *[path("", include(router.urls))],
]
