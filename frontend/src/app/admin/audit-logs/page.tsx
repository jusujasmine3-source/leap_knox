"use client";

import { useState, useMemo } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { formatDate } from "@/lib/utils/format";

interface AuditLogEntry {
  id: string;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  table_name: string | null;
  record_id: number | null;
  description: string | null;
  created_at: string | null;
}

export default function AdminAuditLogs() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");

  const { data: logs = [], isLoading, error } = useQuery({
    queryKey: ["adminAuditLogs"],
    queryFn: () => api.admin.listAuditLogs?.() ?? Promise.resolve([]),
    enabled: !!user,
  });

  const filtered = useMemo(() => {
    return logs.filter((log) => {
      const q = search.toLowerCase();
      return (
        (log.actor_email?.toLowerCase().includes(q) ?? false) ||
        (log.actor_role?.toLowerCase().includes(q) ?? false) ||
        (log.action?.toLowerCase().includes(q) ?? false) ||
        (log.table_name?.toLowerCase().includes(q) ?? false) ||
        (log.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [logs, search]);

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading audit logs…" />;
  if (error) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load audit logs</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<AuditLogEntry>[] = [
    { key: "created_at", header: "Timestamp", render: (row) => formatDate(row.created_at), align: "center" },
    { key: "actor_email", header: "Actor", render: (row) => row.actor_email ?? "System" },
    { key: "actor_role", header: "Role", render: (row) => row.actor_role ? <Badge tone="info">{row.actor_role}</Badge> : "N/A" },
    { key: "action", header: "Action", render: (row) => <code className="text-sm bg-muted px-1.5 rounded">{row.action}</code> },
    { key: "table_name", header: "Table", render: (row) => row.table_name ?? "N/A" },
    { key: "record_id", header: "Record ID", render: (row) => row.record_id?.toString() ?? "N/A", align: "center" },
    { key: "description", header: "Description", render: (row) => row.description ?? "No description" },
  ];

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="Audit Logs"
          description="View system-wide audit trail of administrative actions."
          actions={
            <SearchInput value={search} onChange={(v) => setSearch(v)} placeholder="Search logs…" />
          }
        />

        <DataTable
          columns={columns}
          data={filtered}
          keyFn={(row) => row.id}
          emptyTitle="No audit logs found"
          emptyDescription="Audit logs will appear here as administrative actions are performed."
        />
      </div>
    </PortalFrame>
  );
}