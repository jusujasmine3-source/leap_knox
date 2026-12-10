import logging
from rest_framework.views import exception_handler
from rest_framework.response import Response


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        logging.getLogger("django.request").exception(
            "Unhandled API exception",
            exc_info=(type(exc), exc, exc.__traceback__),
        )
        return Response(
            {"detail": "An unexpected server error occurred.", "status": 500},
            status=500,
        )
    original = response.data
    if isinstance(original, dict) and "detail" not in original:
        response.data = {
            "detail": "Request validation failed.",
            "errors": original,
            "status": response.status_code,
        }
    else:
        response.data = {
            "detail": original.get("detail", original) if isinstance(original, dict) else original,
            "status": response.status_code,
        }
    return response
