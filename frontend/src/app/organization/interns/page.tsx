"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { formatDate, humanize } from "@/lib/utils/format";
import type { Placement, PlacementStatus } from "@/lib/types/models";

const PLACEMENT_STATUS_TONE: Partial<Record<PlacementStatus, "warning" | "success" | "danger">> = {
  active: "success",
};

export default function OrganizationInterns() {
  const { user } = useAuth();

  const orgId = user && user.role === "organization" ? user.organizationProfileId : null;

  const { data: placements = [], isLoading, error } = useQuery({
    queryKey: ["organizationInterns", orgId],
    queryFn: () =>
      api.placements.listForOrganization(orgId as string),
    enabled: !!orgId,
  });

  if (!user || user.role !== "organization") return <Spinner label="Loading your portal…" />;

  if (isLoading) return <Spinner label="Loading interns…" />;
  if (error) {
    return (
      <PortalFrame role="organization">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load interns</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Placement>[] = [
    { key: "studentName", header: "Intern", render: (row) => row.studentName },
    { key: "opportunityTitle", header: "Internship", render: (row) => row.opportunityTitle },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={(row.status && PLACEMENT_STATUS_TONE[row.status]) || "neutral"}>
          {humanize(row.status ?? "unknown")}
        </Badge>
      ),
    },
    { key: "startDate", header: "Start Date", render: (row) => formatDate(row.startDate), align: "center" },
    {
      key: "actions",
      header: "",
      render: (row) => (
        <Link
          href={`/organization/interns/${row.studentId}`}
          className="text-sm font-medium text-primary hover:underline"
        >
          View Details
        </Link>
      ),
    },
  ];

  return (
    <PortalFrame role="organization">
      <div className="space-y-6">
        <PageHeader
          title="Assigned Interns"
          description="View interns currently placed at your organization."
        />

        <DataTable
          columns={columns}
          data={placements}
          keyFn={(row) => row.id}
          emptyTitle="No assigned interns"
          emptyDescription="No interns are currently placed at your organization."
        />
      </div>
    </PortalFrame>
  );
}
