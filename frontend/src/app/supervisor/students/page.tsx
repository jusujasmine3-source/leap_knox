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
import { humanize } from "@/lib/utils/format";
import type { Placement, PlacementStatus } from "@/lib/types/models";

const PLACEMENT_STATUS_TONE: Partial<Record<PlacementStatus, "warning" | "success" | "danger">> = {
  active: "success",
};

export default function SupervisorStudents() {
  const { user } = useAuth();

  const { data: placements = [], isLoading, error } = useQuery({
    queryKey: ["supervisorStudents", user?.id],
    queryFn: () => api.placements.listForSupervisor(user!.id),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading students…" />;
  if (error) {
    return (
      <PortalFrame role="supervisor">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load students</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Placement>[] = [
    { key: "studentName", header: "Student Name", render: (row) => row.studentName },
    { key: "opportunityTitle", header: "Internship", render: (row) => row.opportunityTitle },
    { key: "organizationName", header: "Organization", render: (row) => row.organizationName },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={(row.status && PLACEMENT_STATUS_TONE[row.status]) || "neutral"}>
          {humanize(row.status ?? "unknown")}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (row) => (
        <Link
          href={`/supervisor/students/${row.studentId}`}
          className="text-sm font-medium text-primary hover:underline"
        >
          View Details
        </Link>
      ),
    },
  ];

  return (
    <PortalFrame role="supervisor">
      <div className="space-y-6">
        <PageHeader
          title="My Assigned Students"
          description="View students placed under your supervision."
        />

        <DataTable
          columns={columns}
          data={placements}
          keyFn={(row) => row.id}
          emptyTitle="No assigned students"
          emptyDescription="You have no students assigned to you yet."
        />
      </div>
    </PortalFrame>
  );
}
