from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.response import Response
from apps.accounts.models import StudentProfile
from apps.placements.models import Placement
from .models import Evaluation, InternshipReport
from .services import (
    ReviewWorkflowError,
    review_report,
    save_evaluation,
    submit_report,
    update_evaluation,
)


class ReportSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    placement_id = serializers.SerializerMethodField()
    student_id = serializers.SerializerMethodField()
    student_name = serializers.CharField(source="student.user.full_name", read_only=True)
    reviewed_by_id = serializers.SerializerMethodField()

    class Meta:
        model = InternshipReport
        fields = (
            "id", "placement_id", "student_id", "student_name",
            "report_title", "report_type", "report_content", "status",
            "supervisor_feedback", "submitted_at", "reviewed_by_id",
            "reviewed_at", "created_at",
        )
        read_only_fields = fields

    def get_id(self, obj):
        return str(obj.pk)

    def get_placement_id(self, obj):
        return str(obj.placement_id)

    def get_student_id(self, obj):
        return str(obj.student_id)

    def get_reviewed_by_id(self, obj):
        return str(obj.reviewed_by_id) if obj.reviewed_by_id is not None else None


class ReportCreateSerializer(serializers.Serializer):
    placement_id = serializers.IntegerField(min_value=1)
    report_title = serializers.CharField(min_length=3, max_length=255)
    report_type = serializers.CharField(min_length=1, max_length=255)
    report_content = serializers.CharField(required=False, allow_blank=True)


class ReportReviewSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=("approved", "revision_required"))
    feedback = serializers.CharField(required=False, allow_blank=True, allow_null=True)


class ReportViewSet(viewsets.ModelViewSet):
    queryset = InternshipReport.objects.select_related(
        "placement__supervisor__user",
        "student__user",
        "reviewed_by__user",
    )
    serializer_class = ReportSerializer
    filterset_fields = ("status", "report_type")
    http_method_names = ("get", "post", "head", "options")

    def update(self, request, *args, **kwargs):
        raise PermissionDenied("Reports cannot be edited after submission.")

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
        if request.user.role != "student":
            raise PermissionDenied("Only students can submit reports.")
        try:
            student_profile = request.user.student_profile
        except StudentProfile.DoesNotExist as exc:
            raise PermissionDenied("A student profile is required to submit reports.") from exc
        serializer = ReportCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            placement = Placement.objects.get(
                pk=serializer.validated_data["placement_id"],
                student_id=request.user.pk,
            )
        except Placement.DoesNotExist as exc:
            raise NotFound("Placement was not found for this student.") from exc
        try:
            report = submit_report(
                placement=placement,
                student_profile=student_profile,
                report_title=serializer.validated_data["report_title"],
                report_type=serializer.validated_data["report_type"],
                report_content=serializer.validated_data.get("report_content", ""),
            )
        except ReviewWorkflowError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(ReportSerializer(report).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=("post",))
    def review(self, request, pk=None):
        if request.user.role != "supervisor":
            raise PermissionDenied("Only supervisors can review reports.")
        supervisor = getattr(request.user, "supervisor_profile", None)
        if not supervisor:
            raise PermissionDenied("A supervisor profile is required.")
        report = self.get_object()
        if report.placement.supervisor_id != supervisor.pk:
            raise PermissionDenied("You can review reports only for your assigned placements.")
        serializer = ReportReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            report = review_report(
                report=report,
                supervisor_profile=supervisor,
                decision=serializer.validated_data["decision"],
                feedback=serializer.validated_data.get("feedback", ""),
            )
        except ReviewWorkflowError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(ReportSerializer(report).data)


class EvaluationSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    placement_id = serializers.SerializerMethodField()
    student_id = serializers.SerializerMethodField()
    student_name = serializers.CharField(source="student.user.full_name", read_only=True)
    supervisor_id = serializers.SerializerMethodField()
    supervisor_name = serializers.CharField(source="supervisor.user.full_name", read_only=True)
    performance_score = serializers.DecimalField(
        max_digits=5,
        decimal_places=2,
        min_value=0,
        max_value=100,
        allow_null=True,
        required=False,
    )

    class Meta:
        model = Evaluation
        fields = (
            "id", "placement_id", "student_id", "student_name",
            "supervisor_id", "supervisor_name", "evaluation_type",
            "performance_score", "strengths", "weaknesses",
            "recommendations", "comments", "status", "evaluated_at",
        )
        read_only_fields = (
            "id", "student_id", "student_name", "supervisor_id",
            "supervisor_name", "status", "evaluated_at",
        )

    def get_id(self, obj):
        return str(obj.pk)

    def get_placement_id(self, obj):
        return str(obj.placement_id)

    def get_student_id(self, obj):
        return str(obj.student_id)

    def get_supervisor_id(self, obj):
        return str(obj.supervisor_id)


class EvaluationCreateSerializer(serializers.Serializer):
    placement_id = serializers.IntegerField(min_value=1)
    evaluation_type = serializers.CharField(min_length=1, max_length=255)
    performance_score = serializers.DecimalField(
        max_digits=5,
        decimal_places=2,
        min_value=0,
        max_value=100,
        allow_null=True,
        required=False,
    )
    strengths = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    weaknesses = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    recommendations = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    comments = serializers.CharField(required=False, allow_blank=True, allow_null=True)


class EvaluationViewSet(viewsets.ModelViewSet):
    queryset = Evaluation.objects.select_related(
        "placement__supervisor__user",
        "student__user",
        "supervisor__user",
    )
    serializer_class = EvaluationSerializer
    filterset_fields = ("status", "evaluation_type")
    http_method_names = ("get", "post", "patch", "head", "options")

    def update(self, request, *args, **kwargs):
        raise PermissionDenied("Use PATCH to update an evaluation.")

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.role == "student":
            return queryset.filter(student_id=user.pk)
        if user.role == "supervisor":
            return queryset.filter(supervisor_id=user.pk, placement__supervisor_id=user.pk)
        if user.role == "coordinator":
            coordinator = getattr(user, "coordinator_profile", None)
            if not coordinator or not coordinator.staff_department:
                return queryset.none()
            return queryset.filter(student__department=coordinator.staff_department)
        return queryset.none()

    def create(self, request):
        if request.user.role != "supervisor":
            raise PermissionDenied("Only supervisors can create evaluations.")
        supervisor = getattr(request.user, "supervisor_profile", None)
        if not supervisor:
            raise PermissionDenied("A supervisor profile is required.")
        serializer = EvaluationCreateSerializer(data=request.data)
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
            evaluation = save_evaluation(
                placement=placement,
                supervisor_profile=supervisor,
                evaluation_type=values["evaluation_type"],
                performance_score=values.get("performance_score"),
                strengths=values.get("strengths"),
                weaknesses=values.get("weaknesses"),
                recommendations=values.get("recommendations"),
                comments=values.get("comments"),
            )
        except ReviewWorkflowError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(EvaluationSerializer(evaluation).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        evaluation = self.get_object()
        if request.user.role != "supervisor" or evaluation.supervisor_id != request.user.pk:
            raise PermissionDenied("You can update only your own assigned evaluations.")
        serializer = EvaluationCreateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        values = serializer.validated_data
        if "placement_id" in values and values["placement_id"] != evaluation.placement_id:
            raise ValidationError({"placement_id": "An evaluation cannot be moved to another placement."})
        try:
            evaluation = update_evaluation(evaluation=evaluation, **{
                key: value for key, value in values.items() if key != "placement_id"
            })
        except ReviewWorkflowError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(EvaluationSerializer(evaluation).data)
