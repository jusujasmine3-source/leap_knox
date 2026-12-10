"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import type { Programme } from "@/lib/types/models";

export default function AdminProgrammes() {
  const { user } = useAuth();

  const { data: programmes = [], isLoading, error } = useQuery({
    queryKey: ["adminProgrammes"],
    queryFn: () => api.admin.programmes(),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading programmes…" />;
  if (error) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load programmes</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Programme>[] = [
    { key: "name", header: "Name", render: (row) => row.name },
    { key: "code", header: "Code", render: (row) => row.code },
    { key: "departmentId", header: "Department", render: (row) => row.departmentId },
    { key: "durationMonths", header: "Duration (months)", render: (row) => row.durationMonths, align: "center" },
  ];

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="Programme Management"
          description="Manage academic programmes offered by the university."
        />

        <DataTable
          columns={columns}
          data={programmes}
          keyFn={(row) => row.id}
          emptyTitle="No programmes found"
          emptyDescription="No academic programmes are registered."
        />
      </div>
    </PortalFrame>
  );
}
