from django.urls import path
from rest_framework import routers
from .views import (
    AdminUserViewSet,
    AdminSupervisorViewSet,
    AdminAuditLogViewSet,
    CoordinatorProvisionView,
    PermissionViewSet,
    CoordinatorPermissionViewSet,
    SetupStatusView,
    ProvisionInitialAdminView,
)

router = routers.DefaultRouter()
router.register("users", AdminUserViewSet, basename="admin-users")
router.register("supervisors", AdminSupervisorViewSet, basename="admin-supervisors")
router.register("audit-logs", AdminAuditLogViewSet, basename="admin-audit-logs")
router.register("permissions", PermissionViewSet, basename="admin-permissions")
router.register("coordinator-permissions", CoordinatorPermissionViewSet, basename="admin-coordinator-permissions")

urlpatterns = [
    *router.urls,
    path("coordinators/", CoordinatorProvisionView.as_view(), name="admin-coordinator-provision"),
    path("setup/status/", SetupStatusView.as_view(), name="admin-setup-status"),
    path("setup/provision/", ProvisionInitialAdminView.as_view(), name="admin-setup-provision"),
]
