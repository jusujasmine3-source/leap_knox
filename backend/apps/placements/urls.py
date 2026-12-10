from rest_framework import routers
from .views import PlacementViewSet

router = routers.DefaultRouter()
router.register("placements", PlacementViewSet)
urlpatterns = router.urls
