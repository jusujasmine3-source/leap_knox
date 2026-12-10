"""Disposable local PostgreSQL settings for automated tests.

Safety contract (enforced below, fail-closed):

- the database host must be a loopback address;
- the database name must be ``digital_leap_test`` (Django creates
  ``test_<name>`` databases, optionally with a ``_<suffix>`` for parallel
  runs);
- credentials come from ``DIGITAL_LEAP_TEST_DATABASE_USER`` /
  ``DIGITAL_LEAP_TEST_DATABASE_PASSWORD`` environment variables, never
  from production configuration.

A properly configured local PostgreSQL (for example a throwaway cluster
created with ``initdb -A trust`` on any loopback port) works without code
changes. CI uses the same variables against its PostgreSQL service.

This module deliberately inherits from ``leap_backend.settings`` instead
of copying it, so test and production configuration cannot silently drift
apart. Only the test database, migration wiring, and the throwaway
secret/debug flags are overridden.
"""

import os
from urllib.parse import quote

from django.core.exceptions import ImproperlyConfigured

TEST_DB_HOST = os.environ.get("DIGITAL_LEAP_TEST_DATABASE_HOST", "127.0.0.1")
TEST_DB_PORT = os.environ.get("DIGITAL_LEAP_TEST_DATABASE_PORT", "5432")
TEST_DB_NAME = os.environ.get(
    "DIGITAL_LEAP_TEST_DATABASE_NAME", "digital_leap_test"
)
TEST_DB_USER = os.environ.get("DIGITAL_LEAP_TEST_DATABASE_USER", "postgres")
TEST_DB_PASSWORD = os.environ.get("DIGITAL_LEAP_TEST_DATABASE_PASSWORD", "")

if TEST_DB_HOST not in {"127.0.0.1", "localhost", "::1"}:
    raise ImproperlyConfigured(
        "DIGITAL_LEAP_TEST_DATABASE_HOST must be a loopback address for tests."
    )
if not (
    TEST_DB_NAME == "digital_leap_test"
    or TEST_DB_NAME.startswith("digital_leap_test_")
):
    raise ImproperlyConfigured(
        "DIGITAL_LEAP_TEST_DATABASE_NAME must be digital_leap_test for tests."
    )
if not TEST_DB_PORT.isdigit():
    raise ImproperlyConfigured(
        "DIGITAL_LEAP_TEST_DATABASE_PORT must be a numeric port for tests."
    )

# These must be in place before leap_backend.settings is imported: the main
# settings module fails closed on a missing secret when DEBUG is false, and a
# DATABASE_URL inherited from the developer shell or a .env file must never
# be able to redirect the test run at a real database.
os.environ["DJANGO_DEBUG"] = "true"
os.environ["DJANGO_SECRET_KEY"] = (
    "local-test-only-secret-key-for-disposable-test-databases"
)
os.environ["DATABASE_URL"] = (
    f"postgresql://{quote(TEST_DB_USER, safe='')}:{quote(TEST_DB_PASSWORD, safe='')}"
    f"@{TEST_DB_HOST}:{TEST_DB_PORT}/{TEST_DB_NAME}"
)
os.environ.pop("LEAP_DATABASE_ACCESS", None)
# The host guard above already forces a loopback address, so SSL would only
# get in the way of a throwaway local cluster (which has no certificates).
os.environ["DB_SSLMODE"] = "disable"

from leap_backend.settings import *  # noqa: E402,F401,F403

DEBUG = True
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]

# Domain tables are unmanaged models owned by the external (Supabase)
# schema; the test harness fabricates them in the disposable database.
# Only the custom user model needs real migrations so Django can set up
# the auth tables it depends on. See docs/schema-reconciliation.md.
MIGRATION_MODULES = {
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
