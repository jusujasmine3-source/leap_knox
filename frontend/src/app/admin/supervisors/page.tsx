"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import type { Supervisor } from "@/lib/types/models";
import { formatDate } from "@/lib/utils/format";

export default function AdminSupervisors() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");

  const { data: supervisors = [], isLoading, error } = useQuery({
    queryKey: ["adminSupervisors"],
    queryFn: async () => {
      const result = await api.admin.listSupervisors?.() ?? Promise.resolve([]);
      return result as Supervisor[];
    },
    enabled: !!user,
  });

  const filtered = useMemo(() => {
    return supervisors.filter((s: Supervisor) => {
      const q = search.toLowerCase();
      return (
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.staffDepartment?.toLowerCase().includes(q) ?? false) ||
        (s.position?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [supervisors, search]);

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading supervisors…" />;
  if (error) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load supervisors</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Supervisor>[] = [
    { key: "fullName", header: "Name", render: (row) => `${row.firstName} ${row.lastName}` },
    { key: "email", header: "Email", render: (row) => row.email },
    { key: "staffDepartment", header: "Department", render: (row) => row.staffDepartment ? <Badge tone="info">{row.staffDepartment}</Badge> : <span className="text-text-muted">Not assigned</span> },
    { key: "position", header: "Position", render: (row) => row.position ?? <span className="text-text-muted">Not specified</span> },
    {
      key: "active",
      header: "Status",
      render: (row) => (
        <Badge tone={row.active ? "success" : "neutral"}>
          {row.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    { key: "createdAt", header: "Created", render: (row) => formatDate(row.createdAt), align: "center" },
  ];

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="Supervisor Management"
          description="View and manage academic supervisors."
          actions={
            <SearchInput value={search} onChange={(v) => setSearch(v)} placeholder="Search supervisors…" />
          }
        />

        <DataTable
          columns={columns}
          data={filtered}
          keyFn={(row) => row.id}
          emptyTitle="No supervisors found"
          emptyDescription="No academic supervisors have been added yet."
        />
      </div>
    </PortalFrame>
  );
}