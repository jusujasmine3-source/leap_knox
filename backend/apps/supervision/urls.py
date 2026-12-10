from rest_framework import routers
from .views import StudentAttendanceViewSet

router = routers.DefaultRouter()
router.register("attendance", StudentAttendanceViewSet)
urlpatterns = router.urls
