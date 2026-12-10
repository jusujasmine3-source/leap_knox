import logging
from django.db import DatabaseError, connections
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


logger = logging.getLogger(__name__)


@api_view(("GET",))
@authentication_classes([])
@permission_classes((AllowAny,))
def health_check(request):
    try:
        with connections["default"].cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except DatabaseError:
        logger.exception("Health check database query failed.")
        return Response(
            {"status": "unhealthy", "database": "unavailable"},
            status=503,
        )
    return Response({"status": "ok", "database": "ok"})
