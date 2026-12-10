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
import { formatDate } from "@/lib/utils/format";
import { humanize } from "@/lib/utils/format";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/providers/ToastProvider";
import type { Application, ApplicationStatus } from "@/lib/types/models";

const APPLICATION_STATUS_TONE: Partial<Record<ApplicationStatus, "info" | "warning" | "success" | "danger" | "neutral">> = {
  pending: "info",
  submitted: "info",
  under_review: "warning",
  approved: "success",
  rejected: "danger",
  withdrawn: "neutral",
};

export default function StudentApplications() {
  const { user } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [withdrawDialog, setWithdrawDialog] = useState(false);
  const [withdrawId, setWithdrawId] = useState<string | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const { data: applications = [], isLoading, error } = useQuery({
    queryKey: ["studentApplications", user?.id],
    queryFn: () => api.applications.listForStudent(user!.id),
    enabled: !!user,
  });

  const filtered = useMemo(() => {
    return applications.filter((a) => {
      const matchesSearch =
        a.opportunityTitle.toLowerCase().includes(search.toLowerCase()) ||
        a.organizationName.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !statusFilter || a.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [applications, search, statusFilter]);

  const columns: Column<Application>[] = [
    { key: "opportunityTitle", header: "Opportunity", render: (row) => row.opportunityTitle },
    { key: "organizationName", header: "Organization", render: (row) => row.organizationName },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={(row.status && APPLICATION_STATUS_TONE[row.status]) || "neutral"}>
          {humanize(row.status ?? "unknown")}
        </Badge>
      ),
    },
    { key: "submittedAt", header: "Submitted", render: (row) => formatDate(row.submittedAt), align: "center" },
    {
      key: "actions",
      header: "",
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setWithdrawId(row.id);
            setWithdrawDialog(true);
          }}
          disabled={!["pending", "under_review"].includes(row.status ?? "")}
        >
          Withdraw
        </Button>
      ),
      align: "center",
    },
  ];

  const onWithdraw = async () => {
    if (!withdrawId) return;
    setIsWithdrawing(true);
    try {
      await api.applications.withdraw(user!.id, withdrawId);
      toast.success("Application withdrawn.");
      setWithdrawDialog(false);
      setWithdrawId(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to withdraw application.");
      setWithdrawDialog(false);
      setWithdrawId(null);
    } finally {
      setIsWithdrawing(false);
    }
  };

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading applications…" />;
  if (error) {
    return (
      <PortalFrame role="student">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load applications</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  return (
    <PortalFrame role="student">
      <div className="space-y-6">
        <PageHeader
          title="My Applications"
          description="Track your internship applications and their status."
          actions={
            <SearchInput value={search} onChange={(v) => setSearch(v)} />
          }
        />

        <div className="flex items-center gap-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-text focus:border-primary-500"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="under_review">Under Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="withdrawn">Withdrawn</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          keyFn={(row) => row.id}
          emptyTitle="No applications found"
          emptyDescription="You haven't applied to any internships yet."
        />

        <ConfirmDialog
          open={withdrawDialog}
          onClose={() => setWithdrawDialog(false)}
          onConfirm={onWithdraw}
          title="Withdraw Application"
          message="Are you sure you want to withdraw this application? This cannot be undone."
          confirmLabel="Withdraw"
          loading={isWithdrawing}
        />
      </div>
    </PortalFrame>
  );
}
