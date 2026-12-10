"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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
import type { Opportunity, OpportunityStatus } from "@/lib/types/models";

const OPPORTUNITY_STATUS_TONE: Partial<Record<OpportunityStatus, "success" | "neutral">> = {
  draft: "neutral",
  published: "success",
  open: "success",
  closed: "neutral",
};

export default function StudentOpportunities() {
  const { user } = useAuth();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { data: opportunities = [], isLoading, error } = useQuery({
    queryKey: ["studentOpportunities", search, statusFilter],
    queryFn: () =>
      api.opportunities.list({
        search: search || undefined,
        status: (statusFilter as OpportunityStatus | undefined) || undefined,
      }),
  });

  const filtered = useMemo(() => {
    return opportunities.filter((o) => {
      const matchesSearch =
        o.title.toLowerCase().includes(search.toLowerCase()) ||
        o.organizationName.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !statusFilter || o.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [opportunities, search, statusFilter]);

  const columns: Column<Opportunity>[] = [
    { key: "title", header: "Title", render: (row) => row.title },
    { key: "organization", header: "Organization", render: (row) => row.organizationName },
    { key: "location", header: "Location", render: (row) => row.location },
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
          onClick={() => router.push(`/student/opportunities/${row.id}/apply`)}
          disabled={
            (row.status !== "open" && row.status !== "published") ||
            row.positions === 0
          }
        >
          Apply
        </Button>
      ),
      align: "center",
    },
  ];

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading opportunities…" />;

  return (
    <PortalFrame role="student">
      <div className="space-y-6">
        <PageHeader
          title="Internship Opportunities"
          description="Browse available internship placements and apply."
          actions={
            <div className="flex items-center gap-3">
              <SearchInput value={search} onChange={(v) => setSearch(v)} />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-text focus:border-primary-500"
              >
                <option value="">All statuses</option>
                <option value="open">Open</option>
                <option value="draft">Draft</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          }
        />

        {error && (
          <div className="rounded-lg bg-danger-bg border border-danger/20 px-4 py-3 text-sm text-danger-text">
            {error instanceof Error ? error.message : "Failed to load opportunities."}
          </div>
        )}

        <DataTable
          columns={columns}
          data={filtered}
          keyFn={(row) => row.id}
          emptyTitle="No opportunities found"
          emptyDescription="Try adjusting your search or status filter."
        />
      </div>
    </PortalFrame>
  );
}