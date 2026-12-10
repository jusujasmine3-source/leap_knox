import os
from django.core.management.base import BaseCommand, CommandError
from django.db import connection
from apps.accounts.database_safety import is_local_database_host
from apps.accounts.schema_compatibility import check_protected_schema


class Command(BaseCommand):
    help = "Compare protected Django mappings with an isolated PostgreSQL schema."

    def handle(self, *args, **options):
        if os.getenv("DIGITAL_LEAP_SCHEMA_TEST_DATABASE") != "1":
            raise CommandError(
                "Set DIGITAL_LEAP_SCHEMA_TEST_DATABASE=1 only for an isolated, disposable PostgreSQL database."
            )
        database_name = connection.settings_dict.get("NAME", "")
        host = (connection.settings_dict.get("HOST") or "").lower()
        if (
            not database_name.startswith("digital_leap_test_")
            or "supabase" in host
            or not is_local_database_host(host)
        ):
            raise CommandError(
                "Refusing schema inspection: use a local disposable database named digital_leap_test_*."
            )
        try:
            errors = check_protected_schema(connection)
        except ValueError as exc:
            raise CommandError(str(exc)) from exc
        if errors:
            raise CommandError("\n".join(errors))
        self.stdout.write(self.style.SUCCESS("All 14 protected domain table mappings match PostgreSQL metadata."))
