"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { relativeTime } from "@/lib/utils/format";
import type { ActivityItem } from "@/lib/types/models";

type ActivityRow = ActivityItem & { tone: "info" };

export default function AdminActivity() {
  const { user } = useAuth();

  const { data: activities = [], isLoading, error } = useQuery({
    queryKey: ["adminActivity"],
    queryFn: () => api.admin.listUsers().then((users) =>
      users.map((u) => ({
        id: u.id,
        title: `${u.firstName} ${u.lastName}`,
        description: `${u.role} · ${u.email}`,
        timestamp: u.createdAt,
        tone: "info" as const,
      }))
    ),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading activity log…" />;
  if (error) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load activity log</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const sorted = activities.sort(
    (a, b) => (b.timestamp ?? "").localeCompare(a.timestamp ?? "")
  );

  const columns: Column<ActivityRow>[] = [
    { key: "title", header: "User", render: (row) => row.title },
    { key: "description", header: "Details", render: (row) => row.description },
    {
      key: "tone",
      header: "Type",
      render: (row) => (
        <Badge tone={row.tone}>
          {row.tone.charAt(0).toUpperCase() + row.tone.slice(1)}
        </Badge>
      ),
    },
    { key: "timestamp", header: "Timestamp", render: (row) => relativeTime(row.timestamp), align: "center" },
  ];

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="Activity & Audit Log"
          description="View system activity, user actions, and audit trails."
        />

        <div className="rounded-card border border-border bg-surface shadow-sm p-6">
          <p className="text-sm text-text-muted">
            The activity log displays recent user account activity. In
            production, this will connect to a full audit trail service with
            timestamps, IP addresses, and action details.
          </p>
        </div>

        <DataTable
          columns={columns}
          data={sorted}
          keyFn={(row) => row.id}
          emptyTitle="No activity recorded"
          emptyDescription="No system activity has been recorded yet."
        />
      </div>
    </PortalFrame>
  );
}
