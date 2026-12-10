from django.db.models import Q
from django.utils import timezone
from rest_framework import serializers, viewsets
from rest_framework.exceptions import PermissionDenied
from .models import Opportunity


class OpportunitySerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    organisation_id = serializers.SerializerMethodField()
    organisation_name = serializers.CharField(
        source="organisation.organisation_name",
        read_only=True,
    )
    industry = serializers.CharField(source="organisation.industry", read_only=True, allow_null=True)

    class Meta:
        model = Opportunity
        fields = (
            "id", "organisation_id", "organisation_name", "industry",
            "title", "description", "requirements", "location",
            "available_positions", "application_deadline", "start_date",
            "end_date", "status", "created_at",
        )
        read_only_fields = fields

    def get_id(self, obj):
        return str(obj.pk)

    def get_organisation_id(self, obj):
        return str(obj.organisation_id)


class OpportunityViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Opportunity.objects.select_related("organisation")
    serializer_class = OpportunitySerializer
    filterset_fields = ("status", "organisation_id")
    search_fields = ("title", "description", "requirements", "location", "organisation__organisation_name")
    ordering_fields = ("created_at", "application_deadline", "available_positions")

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.role == "student":
            today = timezone.localdate()
            return queryset.filter(status="open").filter(
                Q(application_deadline__isnull=True)
                | Q(application_deadline__gte=today)
            )
        if user.role == "coordinator":
            return queryset
        return queryset.none()

    def create(self, request, *args, **kwargs):
        raise PermissionDenied(
            "Internship management is unavailable until organization membership and coordinator scope are approved."
        )
