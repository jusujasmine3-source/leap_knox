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
import type { Placement, PlacementStatus } from "@/lib/types/models";

const PLACEMENT_STATUS_TONE: Partial<Record<PlacementStatus, "warning" | "success" | "danger">> = {
  active: "success",
};

export default function StudentPlacements() {
  const { user } = useAuth();

  const { data: placements = [], isLoading, error } = useQuery({
    queryKey: ["studentPlacements", user?.id],
    queryFn: () => api.placements.listForStudent(user!.id),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading placements…" />;
  if (error) {
    return (
      <PortalFrame role="student">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load placements</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Placement>[] = [
    { key: "opportunityTitle", header: "Opportunity", render: (row) => row.opportunityTitle },
    { key: "organizationName", header: "Organization", render: (row) => row.organizationName },
    {
      key: "supervisorName",
      header: "Supervisor",
      render: (row) => row.supervisorName || "Not assigned",
    },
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
    { key: "endDate", header: "End Date", render: (row) => formatDate(row.endDate), align: "center" },
  ];

  return (
    <PortalFrame role="student">
      <div className="space-y-6">
        <PageHeader
          title="My Placements"
          description="View your internship placement details and status."
        />

        <DataTable
          columns={columns}
          data={placements}
          keyFn={(row) => row.id}
          emptyTitle="No placements found"
          emptyDescription="You don't have any internship placements yet. Apply to an opportunity to get started."
        />
      </div>
    </PortalFrame>
  );
}
