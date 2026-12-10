from django.utils import timezone
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.response import Response
from apps.accounts.models import StudentProfile, User
from apps.opportunities.models import Opportunity
from .models import Application
from .services import (
    ApplicationWorkflowError,
    decide_application,
    submit_application,
    withdraw_application,
)


class ApplicationSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    student_id = serializers.SerializerMethodField()
    student_name = serializers.CharField(source="student.user.full_name", read_only=True)
    student_number = serializers.SerializerMethodField()
    internship_id = serializers.SerializerMethodField()
    internship_title = serializers.CharField(source="internship.title", read_only=True)
    organisation_id = serializers.SerializerMethodField()
    organisation_name = serializers.CharField(
        source="internship.organisation.organisation_name",
        read_only=True,
    )
    reviewed_by_id = serializers.SerializerMethodField()
    submitted_at = serializers.DateTimeField(read_only=True, allow_null=True)
    reviewed_at = serializers.DateTimeField(read_only=True, allow_null=True)

    class Meta:
        model = Application
        fields = (
            "id", "student_id", "student_name", "student_number",
            "internship_id", "internship_title", "organisation_id",
            "organisation_name", "cover_letter", "status", "reviewed_by_id",
            "review_remarks", "submitted_at", "reviewed_at",
        )
        read_only_fields = fields

    def get_id(self, obj):
        return str(obj.pk)

    def get_student_id(self, obj):
        return str(obj.student_id)

    def get_student_number(self, obj):
        return str(obj.student.student_id)

    def get_internship_id(self, obj):
        return str(obj.internship_id)

    def get_organisation_id(self, obj):
        return str(obj.internship.organisation_id)

    def get_reviewed_by_id(self, obj):
        return str(obj.reviewed_by_id) if obj.reviewed_by_id is not None else None


class ApplicationCreateSerializer(serializers.Serializer):
    internship_id = serializers.IntegerField(min_value=1)
    cover_letter = serializers.CharField(min_length=20, allow_blank=False)


class ApplicationReviewSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=("approved", "rejected"))
    remarks = serializers.CharField(required=False, allow_blank=True, allow_null=True)


class ApplicationViewSet(viewsets.ModelViewSet):
    queryset = Application.objects.select_related(
        "student__user",
        "internship__organisation",
        "reviewed_by__user",
    )
    serializer_class = ApplicationSerializer
    filterset_fields = ("status", "internship_id")
    search_fields = ("student__user__full_name", "student__user__email", "internship__title")
    http_method_names = ("get", "post", "head", "options")

    def update(self, request, *args, **kwargs):
        raise PermissionDenied("Applications cannot be edited after submission.")

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.role == "student":
            return queryset.filter(student_id=user.pk)
        if user.role == "coordinator":
            profile = getattr(user, "coordinator_profile", None)
            if not profile or not profile.staff_department:
                return queryset.none()
            return queryset.filter(student__department=profile.staff_department)
        return queryset.none()

    def create(self, request):
        if request.user.role != "student":
            raise PermissionDenied("Only students can submit applications.")
        try:
            student_profile = request.user.student_profile
        except StudentProfile.DoesNotExist as exc:
            raise PermissionDenied("A student profile is required to apply.") from exc
        serializer = ApplicationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            internship = Opportunity.objects.get(
                pk=serializer.validated_data["internship_id"],
                status="open",
            )
        except Opportunity.DoesNotExist as exc:
            raise NotFound("Open internship was not found.") from exc
        try:
            application = submit_application(
                student_profile=student_profile,
                internship=internship,
                cover_letter=serializer.validated_data["cover_letter"],
            )
        except ApplicationWorkflowError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(
            ApplicationSerializer(application).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=("post",))
    def withdraw(self, request, pk=None):
        application = self.get_object()
        if request.user.role != "student" or application.student_id != request.user.pk:
            raise PermissionDenied("You cannot withdraw another student's application.")
        try:
            application = withdraw_application(application=application)
        except ApplicationWorkflowError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(ApplicationSerializer(application).data)

    @action(detail=True, methods=("post",))
    def review(self, request, pk=None):
        if request.user.role != "coordinator":
            raise PermissionDenied("Only coordinators can review applications.")
        coordinator = getattr(request.user, "coordinator_profile", None)
        if not coordinator or not coordinator.staff_department:
            raise PermissionDenied("Coordinator department scope is not configured.")
        application = self.get_object()
        serializer = ApplicationReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            application = decide_application(
                application=application,
                coordinator_profile=coordinator,
                decision=serializer.validated_data["decision"],
                remarks=serializer.validated_data.get("remarks", ""),
            )
        except ApplicationWorkflowError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(ApplicationSerializer(application).data)
