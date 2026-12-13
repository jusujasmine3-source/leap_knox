from django.db import migrations, models
from django.db.models import Q, Value
from django.db.models.functions import Now


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="User",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "password",
                    models.TextField(
                        blank=True,
                        db_column="password_hash",
                        null=True,
                    ),
                ),
                ("full_name", models.TextField()),
                ("email", models.TextField(unique=True)),
                ("phone", models.TextField(blank=True, null=True)),
                (
                    "role",
                    models.TextField(
                        choices=[
                            ("student", "Student"),
                            ("coordinator", "LEAP Coordinator"),
                            ("supervisor", "Academic Supervisor"),
                            ("organization", "Host Organization"),
                            ("admin", "LEAP Administrator"),
                        ],
                    ),
                ),
                (
                    "account_status",
                    models.TextField(
                        choices=[
                            ("pending", "Pending"),
                            ("approved", "Approved"),
                            ("rejected", "Rejected"),
                            ("suspended", "Suspended"),
                        ],
                        db_default=Value("pending"),
                    ),
                ),
                ("created_at", models.DateTimeField(db_default=Now(), null=True)),
                ("updated_at", models.DateTimeField(db_default=Now(), null=True)),
            ],
            options={
                "db_table": "users",
                "managed": True,
                "swappable": "AUTH_USER_MODEL",
                "constraints": [
                    models.CheckConstraint(
                        condition=Q(role__in=("student", "coordinator", "supervisor", "organization", "admin")),
                        name="users_role_check",
                    ),
                    models.CheckConstraint(
                        condition=Q(
                            account_status__in=(
                                "pending",
                                "approved",
                                "rejected",
                                "suspended",
                            )
                        ),
                        name="users_account_status_check",
                    ),
                ],
            },
        ),
    ]
