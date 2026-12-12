from django.urls import path
from rest_framework import routers
from .views import (
    AdminUserViewSet,
    AdminSupervisorViewSet,
    AdminAuditLogViewSet,
    CoordinatorProvisionView,
)

router = routers.DefaultRouter()
router.register("users", AdminUserViewSet, basename="admin-users")
router.register("supervisors", AdminSupervisorViewSet, basename="admin-supervisors")
router.register("audit-logs", AdminAuditLogViewSet, basename="admin-audit-logs")

urlpatterns = [
    *router.urls,
    path("coordinators/", CoordinatorProvisionView.as_view(), name="admin-coordinator-provision"),
]
