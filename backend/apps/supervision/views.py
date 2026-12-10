from rest_framework import serializers, status, viewsets
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.response import Response
from apps.placements.models import Placement
from .models import StudentAttendance
from .services import AttendanceWorkflowError, record_attendance


class AttendanceSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    placement_id = serializers.SerializerMethodField()
    student_id = serializers.SerializerMethodField()
    student_name = serializers.CharField(source="student.user.full_name", read_only=True)
    recorded_by_id = serializers.SerializerMethodField()

    class Meta:
        model = StudentAttendance
        fields = (
            "id", "placement_id", "student_id", "student_name",
            "attendance_date", "check_in", "check_out", "status",
            "remarks", "recorded_by_id", "created_at",
        )
        read_only_fields = fields

    def get_id(self, obj):
        return str(obj.pk)

    def get_placement_id(self, obj):
        return str(obj.placement_id)

    def get_student_id(self, obj):
        return str(obj.student_id)

    def get_recorded_by_id(self, obj):
        return str(obj.recorded_by_id) if obj.recorded_by_id is not None else None


class AttendanceCreateSerializer(serializers.Serializer):
    placement_id = serializers.IntegerField(min_value=1)
    attendance_date = serializers.DateField()
    check_in = serializers.TimeField(required=False, allow_null=True)
    check_out = serializers.TimeField(required=False, allow_null=True)
    status = serializers.ChoiceField(choices=("present", "absent", "late", "excused"))
    remarks = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    def validate(self, attrs):
        check_in = attrs.get("check_in")
        check_out = attrs.get("check_out")
        if check_in and check_out and check_out < check_in:
            raise serializers.ValidationError(
                {"check_out": "Check-out cannot precede check-in."}
            )
        return attrs


class StudentAttendanceViewSet(viewsets.ModelViewSet):
    queryset = StudentAttendance.objects.select_related(
        "placement__supervisor__user",
        "student__user",
        "recorded_by__user",
    )
    serializer_class = AttendanceSerializer
    filterset_fields = ("status", "attendance_date", "placement_id")
    http_method_names = ("get", "post", "head", "options")

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.role == "student":
            return queryset.filter(student_id=user.pk)
        if user.role == "supervisor":
            return queryset.filter(placement__supervisor_id=user.pk)
        if user.role == "coordinator":
            coordinator = getattr(user, "coordinator_profile", None)
            if not coordinator or not coordinator.staff_department:
                return queryset.none()
            return queryset.filter(student__department=coordinator.staff_department)
        return queryset.none()

    def create(self, request):
        if request.user.role != "supervisor":
            raise PermissionDenied("Only supervisors can record attendance.")
        supervisor = getattr(request.user, "supervisor_profile", None)
        if not supervisor:
            raise PermissionDenied("A supervisor profile is required.")
        serializer = AttendanceCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            placement = Placement.objects.select_related("student").get(
                pk=serializer.validated_data["placement_id"],
                supervisor_id=supervisor.pk,
            )
        except Placement.DoesNotExist as exc:
            raise NotFound("Assigned placement was not found.") from exc
        values = serializer.validated_data
        try:
            attendance = record_attendance(
                placement=placement,
                supervisor_profile=supervisor,
                attendance_date=values["attendance_date"],
                check_in=values.get("check_in"),
                check_out=values.get("check_out"),
                status=values["status"],
                remarks=values.get("remarks"),
            )
        except AttendanceWorkflowError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(AttendanceSerializer(attendance).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        raise PermissionDenied("Attendance records cannot be edited or deleted through this API.")
