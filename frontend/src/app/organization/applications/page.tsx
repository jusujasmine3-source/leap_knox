"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { formatDate } from "@/lib/utils/format";
import { humanize } from "@/lib/utils/format";
import type { Application, ApplicationStatus } from "@/lib/types/models";

const APPLICATION_STATUS_TONE: Partial<Record<ApplicationStatus, "info" | "warning" | "success" | "danger" | "neutral">> = {
  pending: "info",
  submitted: "info",
  under_review: "warning",
  approved: "success",
  rejected: "danger",
  withdrawn: "neutral",
};

export default function OrganizationApplications() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const orgId = user && user.role === "organization" ? user.organizationProfileId : null;

  const { data: applications = [], isLoading, error } = useQuery({
    queryKey: ["organizationApplications", orgId],
    queryFn: () =>
      api.applications.listForOrganization(orgId!),
    enabled: !!orgId,
  });

  const filtered = useMemo(() => {
    return applications.filter((a) => {
      const matchesSearch =
        a.studentName.toLowerCase().includes(search.toLowerCase()) ||
        a.opportunityTitle.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !statusFilter || a.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [applications, search, statusFilter]);

  if (!user || user.role !== "organization") return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading applications…" />;

  const columns: Column<Application>[] = [
    { key: "studentName", header: "Student", render: (row) => row.studentName },
    { key: "studentNumber", header: "Student No.", render: (row) => row.studentNumber },
    { key: "opportunityTitle", header: "Opportunity", render: (row) => row.opportunityTitle },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={(row.status && APPLICATION_STATUS_TONE[row.status]) || "neutral"}>
          {humanize(row.status ?? "unknown")}
        </Badge>
      ),
    },
    { key: "submittedAt", header: "Submitted", render: (row) => formatDate(row.submittedAt), align: "center" },
    {
      key: "coverLetter",
      header: "Cover Letter",
      render: (row) => {
        const coverLetter = row.coverLetter ?? "";
        return coverLetter.length > 80 ? `${coverLetter.slice(0, 80)}…` : coverLetter;
      },
    },
  ];

  if (isLoading) return <Spinner label="Loading applications…" />;
  if (error) {
    return (
      <PortalFrame role="organization">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load applications</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  return (
    <PortalFrame role="organization">
      <div className="space-y-6">
        <PageHeader
          title="Application Reviews"
          description="Review applications submitted to your organization's opportunities."
          actions={
            <SearchInput value={search} onChange={(v) => setSearch(v)} />
          }
        />

        <div className="flex items-center gap-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-text focus:border-primary-500"
          >
            <option value="">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="withdrawn">Withdrawn</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          keyFn={(row) => row.id}
          emptyTitle="No applications found"
          emptyDescription="No students have applied to your opportunities yet."
        />
      </div>
    </PortalFrame>
  );
}
