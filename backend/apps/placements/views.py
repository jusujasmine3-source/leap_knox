from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.response import Response
from apps.accounts.models import SupervisorProfile, User
from apps.applications.models import Application
from .models import Placement
from .services import (
    PlacementWorkflowError,
    assign_supervisor,
    create_placement,
)


class PlacementSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    application_id = serializers.SerializerMethodField()
    student_id = serializers.SerializerMethodField()
    student_name = serializers.CharField(source="student.user.full_name", read_only=True)
    organisation_id = serializers.SerializerMethodField()
    organisation_name = serializers.CharField(source="organisation.organisation_name", read_only=True)
    internship_id = serializers.SerializerMethodField()
    internship_title = serializers.SerializerMethodField()
    supervisor_id = serializers.SerializerMethodField()
    supervisor_name = serializers.SerializerMethodField()

    class Meta:
        model = Placement
        fields = (
            "id", "application_id", "student_id", "student_name",
            "organisation_id", "organisation_name", "internship_id",
            "internship_title", "supervisor_id", "supervisor_name",
            "start_date", "end_date", "status", "created_at",
        )
        read_only_fields = fields

    def get_id(self, obj):
        return str(obj.pk)

    def get_application_id(self, obj):
        return str(obj.application_id) if obj.application_id is not None else None

    def get_student_id(self, obj):
        return str(obj.student_id)

    def get_organisation_id(self, obj):
        return str(obj.organisation_id)

    def get_internship_id(self, obj):
        return str(obj.application.internship_id) if obj.application_id else None

    def get_internship_title(self, obj):
        return obj.application.internship.title if obj.application_id else None

    def get_supervisor_id(self, obj):
        return str(obj.supervisor_id) if obj.supervisor_id is not None else None

    def get_supervisor_name(self, obj):
        return obj.supervisor.user.full_name if obj.supervisor_id is not None else None


class PlacementCreateSerializer(serializers.Serializer):
    application_id = serializers.IntegerField(min_value=1)
    start_date = serializers.DateField()
    end_date = serializers.DateField()

    def validate(self, attrs):
        if attrs["end_date"] <= attrs["start_date"]:
            raise serializers.ValidationError(
                {"end_date": "End date must be after start date."}
            )
        return attrs


class SupervisorAssignmentSerializer(serializers.Serializer):
    supervisor_id = serializers.IntegerField(min_value=1)


class PlacementViewSet(viewsets.ModelViewSet):
    queryset = Placement.objects.select_related(
        "application__internship",
        "student__user",
        "organisation",
        "supervisor__user",
    )
    serializer_class = PlacementSerializer
    filterset_fields = ("status", "supervisor_id", "organisation_id")
    http_method_names = ("get", "post", "head", "options")

    def update(self, request, *args, **kwargs):
        raise PermissionDenied("Placement records cannot be edited directly.")

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.role == "student":
            return queryset.filter(student_id=user.pk)
        if user.role == "supervisor":
            return queryset.filter(supervisor_id=user.pk)
        if user.role == "coordinator":
            coordinator = getattr(user, "coordinator_profile", None)
            if not coordinator or not coordinator.staff_department:
                return queryset.none()
            return queryset.filter(student__department=coordinator.staff_department)
        return queryset.none()

    def create(self, request):
        if request.user.role != "coordinator":
            raise PermissionDenied("Only coordinators can create placements.")
        coordinator = getattr(request.user, "coordinator_profile", None)
        if not coordinator or not coordinator.staff_department:
            raise PermissionDenied("Coordinator department scope is not configured.")
        serializer = PlacementCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            application = Application.objects.select_related(
                "student", "internship__organisation"
            ).get(
                pk=serializer.validated_data["application_id"],
                student__department=coordinator.staff_department,
            )
        except Application.DoesNotExist as exc:
            raise NotFound("Application was not found in your department.") from exc
        try:
            placement = create_placement(
                application=application,
                coordinator_profile=coordinator,
                start_date=serializer.validated_data["start_date"],
                end_date=serializer.validated_data["end_date"],
            )
        except PlacementWorkflowError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(PlacementSerializer(placement).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=("post",), url_path="assign-supervisor")
    def assign_supervisor_action(self, request, pk=None):
        if request.user.role != "coordinator":
            raise PermissionDenied("Only coordinators can assign supervisors.")
        coordinator = getattr(request.user, "coordinator_profile", None)
        if not coordinator or not coordinator.staff_department:
            raise PermissionDenied("Coordinator department scope is not configured.")
        placement = self.get_object()
        serializer = SupervisorAssignmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            supervisor = User.objects.select_related("supervisor_profile").get(
                pk=serializer.validated_data["supervisor_id"],
                role="supervisor",
                account_status="approved",
                supervisor_profile__staff_department=coordinator.staff_department,
            )
        except (User.DoesNotExist, SupervisorProfile.DoesNotExist) as exc:
            raise NotFound("Approved supervisor was not found in your department.") from exc
        try:
            placement = assign_supervisor(
                placement=placement,
                supervisor_user=supervisor,
                coordinator_profile=coordinator,
            )
        except PlacementWorkflowError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(PlacementSerializer(placement).data)
