"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { humanize } from "@/lib/utils/format";
import { useToast } from "@/components/providers/ToastProvider";
import type { Opportunity, OpportunityStatus } from "@/lib/types/models";

const OPPORTUNITY_STATUS_TONE: Partial<Record<OpportunityStatus, "neutral" | "success">> = {
  open: "success",
  draft: "neutral",
  published: "success",
  closed: "neutral",
};

export default function OrganizationOpportunities() {
  const { user } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const orgId = user && user.role === "organization" ? user.organizationProfileId : null;

  const { data: opportunities = [], isLoading, error } = useQuery({
    queryKey: ["organizationOpportunities", orgId],
    queryFn: () =>
      api.opportunities.list().then((ops) =>
        ops.filter((o) => o.organizationProfileId === orgId)
      ),
    enabled: !!orgId,
  });

  const filtered = useMemo(() => {
    return opportunities.filter((o) => {
      const matchesSearch =
        o.title.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !statusFilter || o.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [opportunities, search, statusFilter]);

  if (!user || user.role !== "organization") return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading opportunities…" />;

  const columns: Column<Opportunity>[] = [
    { key: "title", header: "Title", render: (row) => row.title },
    { key: "location", header: "Location", render: (row) => row.location },
    { key: "sector", header: "Sector", render: (row) => row.sector },
    {
      key: "positions",
      header: "Positions",
      render: (row) => row.positions ?? "Not specified",
      align: "center",
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={(row.status && OPPORTUNITY_STATUS_TONE[row.status]) || "neutral"}>
          {humanize(row.status ?? "unknown")}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            const newStatus = row.status === "published" ? "closed" : "published";
            api.opportunities.setStatus(row.id, newStatus)
              .then(() => toast.success(`Opportunity ${humanize(newStatus)}.`))
              .catch((err: unknown) => toast.error(err instanceof Error ? err.message : "Unable to update status."));
          }}
        >
          {row.status === "published" ? "Close" : "Publish"}
        </Button>
      ),
      align: "center",
    },
  ];

  if (isLoading) return <Spinner label="Loading opportunities…" />;
  if (error) {
    return (
      <PortalFrame role="organization">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load opportunities</h1>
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
          title="Internship Opportunities"
          description="Manage internship opportunities offered by your organization."
          actions={
            <div className="flex items-center gap-3">
              <SearchInput value={search} onChange={(v) => setSearch(v)} />
            </div>
          }
        />

        <div className="flex items-center gap-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-text focus:border-primary-500"
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          keyFn={(row) => row.id}
          emptyTitle="No opportunities found"
          emptyDescription="Your organization has not created any internship opportunities yet."
        />
      </div>
    </PortalFrame>
  );
}
