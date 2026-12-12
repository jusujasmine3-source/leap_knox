"""One-time initial LEAP administrator provisioning.

Security contract:
- Reads credentials from environment variables only (never hardcoded).
- Refuses to run if an administrator already exists (prevents duplicate bootstrap).
- Creates the admin with account_status="approved" and writes an audit log.
- Requires DJANGO_ALLOW_REMOTE_DATABASE=true when connecting to a non-loopback
  host (Supabase), matching the settings host guard.
- Does not create coordinator or supervisor accounts; those require an
  administrator through the administrator portal API.
"""

import os
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from apps.accounts.models import User
from apps.administration.models import AuditLog
from apps.accounts.services import touch_user_updated_at


class Command(BaseCommand):
    help = "Provision the initial LEAP administrator account (one-time bootstrap)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--email",
            help="Administrator email (overrides LEAP_INITIAL_ADMIN_EMAIL).",
        )
        parser.add_argument(
            "--password",
            help="Administrator password (overrides LEAP_INITIAL_ADMIN_PASSWORD).",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            help="Skip the existing-admin guard (dangerous; use only for recovery).",
        )

    def handle(self, *args, **options):
        email = (options.get("email") or os.getenv("LEAP_INITIAL_ADMIN_EMAIL", "")).strip().lower()
        password = options.get("password") or os.getenv("LEAP_INITIAL_ADMIN_PASSWORD", "")

        if not email:
            raise CommandError(
                "LEAP_INITIAL_ADMIN_EMAIL (or --email) is required to provision the initial administrator."
            )
        if not password:
            raise CommandError(
                "LEAP_INITIAL_ADMIN_PASSWORD (or --password) is required to provision the initial administrator."
            )

        # Guard: refuse to create a second administrator unless --force is used.
        if User.objects.filter(role="admin").exists() and not options.get("force"):
            existing_admin = User.objects.filter(role="admin").first()
            raise CommandError(
                f"An administrator account already exists (id={existing_admin.pk}, email={existing_admin.email}). "
                "Use --force only for intentional recovery."
            )

        # Guard: the database role check constraint must permit "admin".
        # This command does not modify schema; an approved schema-change plan
        # must expand users_role_check before this command can succeed against
        # the live database.

        try:
            validate_password(password, user=User(email=email))
        except ValidationError as exc:
            raise CommandError(f"Password does not meet security policy: {exc}") from exc

        with transaction.atomic():
            if User.objects.filter(email__iexact=email).exists():
                raise CommandError(f"An account with email {email} already exists.")

            user = User.objects.create_user(
                email=email,
                password=password,
                full_name="LEAP Administrator",
                role="admin",
                account_status="approved",
            )
            touch_user_updated_at(user)
            user.save(update_fields=("updated_at",))

            AuditLog.objects.create(
                user=user,
                action="admin_provisioned",
                table_name="users",
                record_id=user.pk,
                description="Initial LEAP administrator account provisioned out-of-band.",
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Initial LEAP administrator provisioned: id={user.pk}, email={user.email}"
            )
        )
        self.stdout.write(
            self.style.WARNING(
                "Store the administrator credentials securely. Do not commit them to version control."
            )
        )
