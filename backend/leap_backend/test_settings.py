import os
from datetime import timedelta
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured

from apps.accounts.database_safety import is_local_database_host


BASE_DIR = Path(__file__).resolve().parent.parent

_DATABASE_HOST = os.environ.get("DIGITAL_LEAP_TEST_DATABASE_HOST")
_DATABASE_PORT = os.environ.get("DIGITAL_LEAP_TEST_DATABASE_PORT")
_DATABASE_NAME = os.environ.get("DIGITAL_LEAP_TEST_DATABASE_NAME")

if (
    _DATABASE_HOST != "127.0.0.1"
    or not is_local_database_host(_DATABASE_HOST)
    or _DATABASE_PORT != "5432"
    or _DATABASE_NAME != "digital_leap_test"
):
    raise ImproperlyConfigured(
        "Local tests require DIGITAL_LEAP_TEST_DATABASE_HOST=127.0.0.1, "
        "DIGITAL_LEAP_TEST_DATABASE_PORT=5432, and "
        "DIGITAL_LEAP_TEST_DATABASE_NAME=digital_leap_test."
    )

SECRET_KEY = "local-test-only-not-a-secret"
DEBUG = True
ALLOWED_HOSTS = ["127.0.0.1", "localhost", "testserver"]

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "django_filters",
    "rest_framework",
    "rest_framework_simplejwt",
    "drf_spectacular",
    "apps.accounts.apps.AccountsConfig",
    "apps.academics.apps.AcademicsConfig",
    "apps.organizations.apps.OrganizationsConfig",
    "apps.opportunities.apps.OpportunitiesConfig",
    "apps.applications.apps.ApplicationsConfig",
    "apps.placements.apps.PlacementsConfig",
    "apps.supervision.apps.SupervisionConfig",
    "apps.reports.apps.ReportsConfig",
    "apps.notifications.apps.NotificationsConfig",
    "apps.administration.apps.AdministrationConfig",
    "apps.analytics.apps.AnalyticsConfig",
]

# Test configuration must model the protected Supabase schema strategy:
# Django owns framework tables, while project-domain tables are supplied by
# the disposable test database and their legacy migration modules are disabled.
MIGRATION_MODULES = {
    # Test-only migration module: creates users physically so Django auth/admin
    # migrations can resolve their swappable foreign-key dependencies.
    # The production Supabase migration remains managed=False.
    "accounts": "apps.accounts.test_migrations",
    "academics": None,
    "organizations": None,
    "opportunities": None,
    "applications": None,
    "placements": None,
    "supervision": None,
    "reports": None,
    "notifications": None,
    "administration": None,
    "analytics": None,
}

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "leap_backend.urls"
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]
WSGI_APPLICATION = "leap_backend.wsgi.application"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": _DATABASE_NAME,
        "USER": "postgres",
        "PASSWORD": "",
        "HOST": _DATABASE_HOST,
        "PORT": _DATABASE_PORT,
        "CONN_MAX_AGE": 0,
        "OPTIONS": {"sslmode": "disable"},
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
AUTH_USER_MODEL = "accounts.User"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

REST_FRAMEWORK = {
    "DEFAULT_RENDERER_CLASSES": ("leap_backend.renderers.CamelCaseJSONRenderer",),
    "DEFAULT_PARSER_CLASSES": ("leap_backend.parsers.CamelCaseJSONParser",),
    "DEFAULT_AUTHENTICATION_CLASSES": ("apps.accounts.authentication.CookieJWTAuthentication",),
    "DEFAULT_PERMISSION_CLASSES": ("rest_framework.permissions.IsAuthenticated",),
    "DEFAULT_FILTER_BACKENDS": (
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ),
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "leap_backend.exceptions.api_exception_handler",
    "DEFAULT_THROTTLE_CLASSES": (
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ),
    "DEFAULT_THROTTLE_RATES": {"anon": "100/hour", "user": "1000/hour"},
}
SPECTACULAR_SETTINGS = {
    "TITLE": "Digital LEAP Internship Management API",
    "DESCRIPTION": "Role-based REST API for the Digital LEAP system",
    "VERSION": "1.0.0",
}
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=30),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": False,
}
AUTHENTICATION_BACKENDS = ("apps.accounts.authentication.EmailPasswordBackend",)

CORS_ALLOWED_ORIGINS = []
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = []
SESSION_COOKIE_SECURE = False
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SECURE = False
CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SAMESITE = "Lax"
SECURE_SSL_REDIRECT = False
SECURE_HSTS_SECONDS = 0
SECURE_HSTS_INCLUDE_SUBDOMAINS = False
SECURE_HSTS_PRELOAD = False
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"
SECURE_REFERRER_POLICY = "same-origin"

EMAIL_HOST = "localhost"
EMAIL_PORT = 25
EMAIL_HOST_USER = ""
EMAIL_HOST_PASSWORD = ""
EMAIL_USE_TLS = False
DEFAULT_FROM_EMAIL = "test@localhost"
PASSWORD_RESET_URL = "http://127.0.0.1/reset"
