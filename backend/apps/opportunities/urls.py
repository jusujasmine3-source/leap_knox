from rest_framework import routers
from .views import OpportunityViewSet

router = routers.DefaultRouter()
router.register("opportunities", OpportunityViewSet)
urlpatterns = router.urls
