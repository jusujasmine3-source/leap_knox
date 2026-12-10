"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import type { Department } from "@/lib/types/models";

export default function AdminDepartments() {
  const { user } = useAuth();

  const { data: departments = [], isLoading, error } = useQuery({
    queryKey: ["adminDepartments"],
    queryFn: () => api.admin.departments(),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading departments…" />;
  if (error) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load departments</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Department>[] = [
    { key: "name", header: "Name", render: (row) => row.name },
    { key: "code", header: "Code", render: (row) => row.code },
  ];

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="Department Management"
          description="Manage academic departments within the university."
        />

        <DataTable
          columns={columns}
          data={departments}
          keyFn={(row) => row.id}
          emptyTitle="No departments found"
          emptyDescription="No academic departments are registered."
        />
      </div>
    </PortalFrame>
  );
}