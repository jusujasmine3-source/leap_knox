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
import type { OrganizationProfile } from "@/lib/types/models";

export default function AdminOrganizations() {
  const { user } = useAuth();

  const { data: organizations = [], isLoading, error } = useQuery({
    queryKey: ["adminOrganizations"],
    queryFn: () => api.organizations.list(),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading organizations…" />;
  if (error) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load organizations</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<OrganizationProfile>[] = [
    { key: "name", header: "Name", render: (row) => row.name },
    { key: "sector", header: "Sector", render: (row) => row.sector },
    { key: "location", header: "Location", render: (row) => row.location },
    { key: "contactName", header: "Contact Name", render: (row) => row.contactName },
    { key: "contactEmail", header: "Contact Email", render: (row) => row.contactEmail },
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
          title="Organization Management"
          description="Manage host organizations partnered with the university."
        />

        <DataTable
          columns={columns}
          data={organizations}
          keyFn={(row) => row.id}
          emptyTitle="No organizations found"
          emptyDescription="No host organizations are registered."
        />
      </div>
    </PortalFrame>
  );
}
