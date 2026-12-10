"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { formatDate } from "@/lib/utils/format";
import { humanize } from "@/lib/utils/format";
import type { Assessment } from "@/lib/types/models";

export default function StudentAssessments() {
  const { user } = useAuth();

  const { data: assessments = [], isLoading, error } = useQuery({
    queryKey: ["studentAssessments", user?.id],
    queryFn: () => api.assessments.listForStudent(user!.id),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading assessments…" />;
  if (error) {
    return (
      <PortalFrame role="student">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load assessments</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Assessment>[] = [
    { key: "studentName", header: "Student", render: (row) => row.studentName },
    { key: "supervisorName", header: "Supervisor", render: (row) => row.supervisorName },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={row.status === "completed" ? "success" : "warning"}>
            {humanize(row.status ?? "unknown")}
        </Badge>
      ),
    },
    { key: "overallScore", header: "Overall Score", render: (row) => (row.overallScore != null ? `${row.overallScore} / 100` : "—"), align: "center" },
    { key: "completedAt", header: "Completed", render: (row) => formatDate(row.completedAt), align: "center" },
  ];

  return (
    <PortalFrame role="student">
      <div className="space-y-6">
        <PageHeader
          title="My Assessments"
          description="View your internship assessment results from your supervisor."
        />

        <DataTable
          columns={columns}
          data={assessments}
          keyFn={(row) => row.id}
          emptyTitle="No assessments found"
          emptyDescription="No assessments have been completed yet."
        />
      </div>
    </PortalFrame>
  );
}
