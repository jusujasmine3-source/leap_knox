import os

os.environ.setdefault("LEAP_DATABASE_ACCESS", "explicit-remote")

from .settings import *


MIGRATION_MODULES = {
    "accounts": "apps.accounts.supabase_migrations",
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
