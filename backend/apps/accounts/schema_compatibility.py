from django.db import models
from django.db.models import Value
from django.db.models.functions import Now
from django.db.models.fields import NOT_PROVIDED
from apps.accounts.models import CoordinatorProfile, StudentProfile, SupervisorProfile, User
from apps.administration.models import AccountApproval, AuditLog, CoordinatorPermission, Permission
from apps.applications.models import Application
from apps.notifications.models import Notification
from apps.opportunities.models import Opportunity
from apps.organizations.models import Organisation
from apps.placements.models import Placement
from apps.reports.models import Evaluation, InternshipReport
from apps.supervision.models import StudentAttendance


PROTECTED_MODELS = (
    User,
    StudentProfile,
    CoordinatorProfile,
    SupervisorProfile,
    Organisation,
    Opportunity,
    Application,
    Placement,
    InternshipReport,
    Evaluation,
    Notification,
    AccountApproval,
    AuditLog,
    CoordinatorPermission,
    Permission,
    StudentAttendance,
)


def _expected_unique_column_groups(model):
    unique_groups = set()
    for field in model._meta.local_fields:
        if field.unique and not field.primary_key:
            unique_groups.add((field.column,))
    for constraint in model._meta.constraints:
        if isinstance(constraint, models.UniqueConstraint):
            unique_groups.add(tuple(model._meta.get_field(name).column for name in constraint.fields))
    return unique_groups


def _expected_check_constraints(model):
    return {
        constraint.name
        for constraint in model._meta.constraints
        if isinstance(constraint, models.CheckConstraint)
    }


def check_protected_schema(connection):
    if connection.vendor != "postgresql":
        raise ValueError("Protected schema compatibility requires PostgreSQL.")

    errors = []
    with connection.cursor() as cursor:
        table_rows = connection.introspection.get_table_list(cursor)
        existing_tables = {
            table.name
            for table in table_rows
            if getattr(table, "type", "t") == "t"
        }
        for model in PROTECTED_MODELS:
            table_name = model._meta.db_table
            if table_name not in existing_tables:
                errors.append(f"Missing public table {table_name}.")
                continue

            columns = connection.introspection.get_table_description(cursor, table_name)
            actual_columns = {column.name: column for column in columns}
            expected_fields = {
                field.column: field
                for field in model._meta.local_concrete_fields
            }
            if actual_columns.keys() != expected_fields.keys():
                missing = sorted(expected_fields.keys() - actual_columns.keys())
                unexpected = sorted(actual_columns.keys() - expected_fields.keys())
                errors.append(
                    f"{table_name} columns differ; missing={missing}, unexpected={unexpected}."
                )
                continue

            cursor.execute(
                """
                SELECT column_name, data_type, is_nullable, is_identity,
                       identity_generation, column_default
                FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = %s
                """,
                [table_name],
            )
            column_metadata = {
                row[0]: {
                    "data_type": row[1],
                    "nullable": row[2] == "YES",
                    "identity": row[3] == "YES",
                    "identity_generation": row[4],
                    "default": row[5],
                }
                for row in cursor.fetchall()
            }
            for column_name, field in expected_fields.items():
                actual = column_metadata[column_name]
                expected_type = field.db_type(connection)
                normalized_type = {
                    "time": "time without time zone",
                    "timestamp": "timestamp without time zone",
                }.get(expected_type, expected_type)
                if actual["data_type"] != normalized_type:
                    errors.append(
                        f"{table_name}.{column_name} type is {actual['data_type']}; "
                        f"expected {normalized_type}."
                    )
                if actual["nullable"] != field.null:
                    errors.append(
                        f"{table_name}.{column_name} nullability differs from the model."
                    )
                expected_identity = isinstance(field, models.BigAutoField)
                if actual["identity"] != expected_identity:
                    errors.append(
                        f"{table_name}.{column_name} identity definition differs."
                    )
                if expected_identity and actual["identity_generation"] != "ALWAYS":
                    errors.append(
                        f"{table_name}.{column_name} must be GENERATED ALWAYS."
                    )
                if field.db_default is not NOT_PROVIDED:
                    actual_default = (actual["default"] or "").lower()
                    if isinstance(field.db_default, Now):
                        default_matches = "now()" in actual_default
                    elif isinstance(field.db_default, Value):
                        value = field.db_default.value
                        expected_value = str(value).lower()
                        if isinstance(value, bool):
                            expected_value = "true" if value else "false"
                        default_matches = expected_value in actual_default
                    else:
                        default_matches = bool(actual_default)
                    if not default_matches:
                        errors.append(
                            f"{table_name}.{column_name} database default differs."
                        )

            constraints = connection.introspection.get_constraints(cursor, table_name)
            expected_pk = (model._meta.pk.column,)
            actual_pk = {
                tuple(details["columns"])
                for details in constraints.values()
                if details.get("primary_key")
            }
            if actual_pk != {expected_pk}:
                errors.append(f"{table_name} primary key differs from {expected_pk}.")

            actual_unique = {
                tuple(details["columns"])
                for details in constraints.values()
                if details.get("unique") and not details.get("primary_key")
            }
            expected_unique = _expected_unique_column_groups(model)
            if actual_unique != expected_unique:
                errors.append(
                    f"{table_name} unique constraints differ; "
                    f"actual={sorted(actual_unique)}, expected={sorted(expected_unique)}."
                )

            actual_foreign_keys = {
                (tuple(details["columns"]), tuple(details["foreign_key"]))
                for details in constraints.values()
                if details.get("foreign_key")
            }
            expected_foreign_keys = {
                (
                    (field.column,),
                    (field.remote_field.model._meta.db_table, field.target_field.column),
                )
                for field in model._meta.local_fields
                if field.is_relation and field.remote_field
            }
            if actual_foreign_keys != expected_foreign_keys:
                errors.append(
                    f"{table_name} foreign-key targets differ; "
                    f"actual={sorted(actual_foreign_keys)}, "
                    f"expected={sorted(expected_foreign_keys)}."
                )

            actual_checks = {
                name
                for name, details in constraints.items()
                if details.get("check")
            }
            expected_checks = _expected_check_constraints(model)
            if actual_checks != expected_checks:
                errors.append(
                    f"{table_name} check constraints differ; "
                    f"actual={sorted(actual_checks)}, expected={sorted(expected_checks)}."
                )

    return errors
