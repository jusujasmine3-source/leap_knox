from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.db import models
from django.db.models import Q, Value
from django.db.models.functions import Now


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")
        full_name = extra_fields.pop("full_name", "")
        if not full_name.strip():
            raise ValueError("Full name is required")
        if not password:
            raise ValueError("Password is required")
        user = self.model(
            email=self.normalize_email(email).strip().lower(),
            full_name=full_name.strip(),
            **extra_fields,
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        raise ValueError(
            "Administrator provisioning is blocked until the approved database "
            "role constraint change is applied."
        )


class User(AbstractBaseUser):
    ROLE_CHOICES = (
        ("student", "Student"),
        ("coordinator", "LEAP Coordinator"),
        ("supervisor", "Academic Supervisor"),
        ("organization", "Host Organization"),
        ("admin", "LEAP Administrator"),
    )
    ACCOUNT_STATUS_CHOICES = (
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("suspended", "Suspended"),
    )

    id = models.BigAutoField(primary_key=True)
    full_name = models.TextField()
    email = models.TextField(unique=True)
    password = models.TextField(db_column="password_hash", null=True, blank=True)
    phone = models.TextField(null=True, blank=True)
    role = models.TextField(choices=ROLE_CHOICES)
    account_status = models.TextField(
        choices=ACCOUNT_STATUS_CHOICES,
        db_default=Value("pending"),
    )
    created_at = models.DateTimeField(null=True, db_default=Now())
    updated_at = models.DateTimeField(null=True, db_default=Now())
    last_login = None

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    class Meta:
        managed = False
        db_table = "users"
        constraints = [
            models.CheckConstraint(
                condition=Q(role__in=("student", "coordinator", "supervisor", "organization", "admin")),
                name="users_role_check",
            ),
            models.CheckConstraint(
                condition=Q(account_status__in=("pending", "approved", "rejected", "suspended")),
                name="users_account_status_check",
            ),
        ]

    @property
    def is_active(self):
        return self.account_status == "approved"

    @property
    def is_staff(self):
        return self.role == "admin" and self.is_active

    @property
    def is_superuser(self):
        return False

    @property
    def first_name(self):
        parts = self.full_name.split()
        return parts[0] if parts else ""

    @property
    def last_name(self):
        parts = self.full_name.split()
        return " ".join(parts[1:]) if len(parts) > 1 else ""

    def get_full_name(self):
        return self.full_name

    def get_short_name(self):
        return self.first_name

    def has_perm(self, perm, obj=None):
        return self.is_staff

    def has_module_perms(self, app_label):
        return self.is_staff


class StudentProfile(models.Model):
    user = models.OneToOneField(
        User,
        primary_key=True,
        db_column="id",
        on_delete=models.CASCADE,
        related_name="student_profile",
    )
    student_id = models.BigIntegerField(unique=True)
    programme = models.TextField()
    department = models.TextField(null=True, blank=True)
    year_of_study = models.IntegerField(null=True, blank=True)
    academic_level = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "student_profiles"
        constraints = [
            models.CheckConstraint(
                condition=Q(student_id__gte=905000000, student_id__lte=905009999),
                name="student_profiles_student_id_check",
            ),
        ]

    @property
    def id(self):
        return self.user_id


class CoordinatorProfile(models.Model):
    user = models.OneToOneField(
        User,
        primary_key=True,
        db_column="id",
        on_delete=models.CASCADE,
        related_name="coordinator_profile",
    )
    coordinator_id = models.BigIntegerField(unique=True)
    staff_department = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "coordinator_profiles"
        constraints = [
            models.CheckConstraint(
                condition=Q(coordinator_id__gte=905010000, coordinator_id__lte=905019999),
                name="coordinator_profiles_coordinator_id_check",
            ),
        ]

    @property
    def id(self):
        return self.user_id


class SupervisorProfile(models.Model):
    user = models.OneToOneField(
        User,
        primary_key=True,
        db_column="id",
        on_delete=models.CASCADE,
        related_name="supervisor_profile",
    )
    supervisor_id = models.BigIntegerField(unique=True)
    staff_department = models.TextField(null=True, blank=True)
    position = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "supervisor_profiles"
        constraints = [
            models.CheckConstraint(
                condition=Q(supervisor_id__gte=905020000, supervisor_id__lte=905029999),
                name="supervisor_profiles_supervisor_id_check",
            ),
        ]

    @property
    def id(self):
        return self.user_id
