from rest_framework import routers
from .views import EvaluationViewSet, ReportViewSet

router = routers.DefaultRouter()
router.register("reports", ReportViewSet)
router.register("evaluations", EvaluationViewSet)
urlpatterns = router.urls
