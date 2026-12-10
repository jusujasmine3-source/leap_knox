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
import type { InternshipReport, ReportStatus } from "@/lib/types/models";

const REPORT_STATUS_TONE: Partial<Record<ReportStatus, "neutral" | "info" | "warning" | "success">> = {
  draft: "neutral",
  submitted: "info",
  under_review: "warning",
  reviewed: "success",
  approved: "success",
  revision_required: "warning",
};

export default function CoordinatorReports() {
  const { user } = useAuth();

  const { data: reports = [], isLoading, error } = useQuery({
    queryKey: ["coordinatorReports"],
    queryFn: () => api.reports.listAll(),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading reports…" />;
  if (error) {
    return (
      <PortalFrame role="coordinator">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load reports</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<InternshipReport>[] = [
    { key: "studentName", header: "Student", render: (row) => row.studentName },
    { key: "title", header: "Title", render: (row) => row.title },
    { key: "period", header: "Period", render: (row) => row.period },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={(row.status && REPORT_STATUS_TONE[row.status]) || "neutral"}>
          {humanize(row.status ?? "unknown")}
        </Badge>
      ),
    },
    { key: "submittedAt", header: "Submitted", render: (row) => formatDate(row.submittedAt), align: "center" },
    { key: "feedback", header: "Feedback", render: (row) => row.feedback || "—" },
  ];

  return (
    <PortalFrame role="coordinator">
      <div className="space-y-6">
        <PageHeader
          title="Report Management"
          description="View all internship reports submitted by students."
        />

        <DataTable
          columns={columns}
          data={reports}
          keyFn={(row) => row.id}
          emptyTitle="No reports found"
          emptyDescription="No internship reports have been submitted."
        />
      </div>
    </PortalFrame>
  );
}
