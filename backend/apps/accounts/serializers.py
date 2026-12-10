from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import User


class UserSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    full_name = serializers.CharField(read_only=True)
    first_name = serializers.CharField(read_only=True)
    last_name = serializers.CharField(read_only=True)
    active = serializers.BooleanField(source="is_active", read_only=True)
    created_at = serializers.DateTimeField(read_only=True, allow_null=True)
    updated_at = serializers.DateTimeField(read_only=True, allow_null=True)
    student_id = serializers.SerializerMethodField()
    programme = serializers.SerializerMethodField()
    department = serializers.SerializerMethodField()
    year_of_study = serializers.SerializerMethodField()
    academic_level = serializers.SerializerMethodField()
    coordinator_id = serializers.SerializerMethodField()
    staff_department = serializers.SerializerMethodField()
    supervisor_id = serializers.SerializerMethodField()
    position = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id", "full_name", "first_name", "last_name", "email", "phone",
            "role", "account_status", "active", "created_at", "updated_at",
            "student_id", "programme", "department", "year_of_study",
            "academic_level", "coordinator_id", "staff_department",
            "supervisor_id", "position",
        )
        read_only_fields = fields

    def get_id(self, obj):
        return str(obj.pk)

    def _profile_value(self, obj, profile_name, field_name):
        profile = getattr(obj, profile_name, None)
        value = getattr(profile, field_name, None) if profile else None
        return str(value) if field_name.endswith("_id") and value is not None else value

    def get_student_id(self, obj):
        return self._profile_value(obj, "student_profile", "student_id")

    def get_programme(self, obj):
        return self._profile_value(obj, "student_profile", "programme")

    def get_department(self, obj):
        return self._profile_value(obj, "student_profile", "department")

    def get_year_of_study(self, obj):
        return self._profile_value(obj, "student_profile", "year_of_study")

    def get_academic_level(self, obj):
        return self._profile_value(obj, "student_profile", "academic_level")

    def get_coordinator_id(self, obj):
        return self._profile_value(obj, "coordinator_profile", "coordinator_id")

    def get_staff_department(self, obj):
        profile_name = {
            "coordinator": "coordinator_profile",
            "supervisor": "supervisor_profile",
        }.get(obj.role)
        return self._profile_value(obj, profile_name, "staff_department") if profile_name else None

    def get_supervisor_id(self, obj):
        return self._profile_value(obj, "supervisor_profile", "supervisor_id")

    def get_position(self, obj):
        return self._profile_value(obj, "supervisor_profile", "position")


class RegisterSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    student_number = serializers.IntegerField(min_value=905000000, max_value=905009999)
    programme = serializers.CharField(max_length=255)
    department = serializers.CharField(max_length=255, required=False, allow_blank=True)
    year_of_study = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    academic_level = serializers.CharField(max_length=255, required=False, allow_blank=True)

    def to_internal_value(self, data):
        if "role" in data:
            raise serializers.ValidationError({"role": "Role is assigned by the server."})
        return super().to_internal_value(data)

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_student_number(self, value):
        from .models import StudentProfile

        if StudentProfile.objects.filter(student_id=value).exists():
            raise serializers.ValidationError("This student number is already registered.")
        return value

    def validate_programme(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Programme is required.")
        return value

    def validate_password(self, value):
        validate_password(value, user=User(email=self.initial_data.get("email", "")))
        return value

    def create(self, validated_data):
        from .services import register_student

        full_name = " ".join(
            part for part in (validated_data.pop("first_name"), validated_data.pop("last_name"))
            if part.strip()
        )
        validated_data["full_name"] = full_name
        validated_data["student_id"] = validated_data.pop("student_number")
        return register_student(**validated_data)


class AccountApprovalSerializer(serializers.Serializer):
    user_id = serializers.IntegerField(min_value=1)
    decision = serializers.ChoiceField(choices=("approved", "rejected"))
    remarks = serializers.CharField(required=False, allow_blank=True, allow_null=True)
