from django.db.models import Count, Q
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.models import User
from apps.applications.models import Application
from apps.notifications.models import Notification
from apps.opportunities.models import Opportunity
from apps.placements.models import Placement
from apps.reports.models import Evaluation, InternshipReport


class DashboardView(APIView):
    def get(self, request):
        user = request.user
        if user.role == "student":
            stats = [
                {"label": "Applications", "value": Application.objects.filter(student_id=user.pk).count()},
                {"label": "Placements", "value": Placement.objects.filter(student_id=user.pk).count()},
                {"label": "Reports", "value": InternshipReport.objects.filter(student_id=user.pk).count()},
                {
                    "label": "Available opportunities",
                    "value": Opportunity.objects.filter(status="open").filter(
                        Q(application_deadline__isnull=True)
                        | Q(application_deadline__gte=timezone.localdate())
                    ).count(),
                },
                {"label": "Unread notifications", "value": Notification.objects.filter(user_id=user.pk, is_read=False).count()},
            ]
        elif user.role == "supervisor":
            if not getattr(user, "supervisor_profile", None):
                raise PermissionDenied("A supervisor profile is required for analytics.")
            placements = Placement.objects.filter(supervisor_id=user.pk)
            stats = [
                {"label": "Assigned placements", "value": placements.count()},
                {"label": "Reports pending review", "value": InternshipReport.objects.filter(placement__supervisor_id=user.pk, status="submitted").count()},
                {"label": "Evaluations", "value": Evaluation.objects.filter(supervisor_id=user.pk).count()},
                {"label": "Attendance records", "value": placements.aggregate(total=Count("attendance_records"))["total"] or 0},
            ]
        elif user.role == "admin":
            if not user.is_active:
                raise PermissionDenied("An approved administrator account is required.")
            stats = [
                {"label": "Total users", "value": User.objects.count()},
                {"label": "Students", "value": User.objects.filter(role="student").count()},
                {"label": "Pending account approvals", "value": User.objects.filter(role="student", account_status="pending").count()},
                {"label": "Open opportunities", "value": Opportunity.objects.filter(status="open").count()},
                {"label": "Placements", "value": Placement.objects.count()},
            ]
        elif user.role == "coordinator":
            coordinator = getattr(user, "coordinator_profile", None)
            if not coordinator or not coordinator.staff_department:
                raise PermissionDenied("Coordinator department scope is not configured.")
            students = User.objects.filter(
                role="student",
                student_profile__department=coordinator.staff_department,
            )
            apps = Application.objects.filter(
                student__department=coordinator.staff_department,
            )
            placements = Placement.objects.filter(
                student__department=coordinator.staff_department,
            )
            stats = [
                {"label": "Students", "value": students.count()},
                {"label": "Pending applications", "value": apps.filter(status="pending").count()},
                {"label": "Placements", "value": placements.count()},
                {"label": "Pending account approvals", "value": students.filter(account_status="pending").count()},
            ]
        else:
            raise PermissionDenied("No dashboard is available for this account role.")
        return Response({"stats": stats})
