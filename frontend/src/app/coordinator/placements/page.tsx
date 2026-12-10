"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Dialog } from "@/components/ui/Dialog";
import { FormField, Input } from "@/components/ui/Input";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { formatDate } from "@/lib/utils/format";
import { humanize } from "@/lib/utils/format";
import { useToast } from "@/components/providers/ToastProvider";
import type { Placement, PlacementStatus } from "@/lib/types/models";

const PLACEMENT_STATUS_TONE: Partial<Record<PlacementStatus, "warning" | "success" | "danger">> = {
  active: "success",
};

export default function CoordinatorPlacements() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [applicationId, setApplicationId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedSupervisors, setSelectedSupervisors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const { data: placements = [], isLoading, error } = useQuery({
    queryKey: ["coordinatorPlacements"],
    queryFn: () => api.placements.listAll(),
    enabled: !!user,
  });
  const { data: applications = [] } = useQuery({
    queryKey: ["coordinatorApplications"],
    queryFn: () => api.applications.listAll(),
    enabled: !!user,
  });
  const { data: supervisors = [] } = useQuery({
    queryKey: ["coordinatorSupervisors", user?.id],
    queryFn: () => api.supervisors.listForCoordinator(user!.id),
    enabled: !!user,
  });

  const availableApplications = applications.filter(
    (application) =>
      application.status === "approved" &&
      !placements.some((placement) => placement.applicationId === application.id),
  );

  const createPlacement = async () => {
    if (!user || !applicationId || !startDate || !endDate) return;
    setIsSaving(true);
    try {
      await api.placements.create(user.id, applicationId, startDate, endDate);
      await queryClient.invalidateQueries({ queryKey: ["coordinatorPlacements"] });
      toast.success("Placement created.");
      setCreateDialogOpen(false);
      setApplicationId("");
      setStartDate("");
      setEndDate("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to create placement.");
    } finally {
      setIsSaving(false);
    }
  };

  const assignSupervisor = async (placement: Placement) => {
    const supervisorId = selectedSupervisors[placement.id];
    if (!supervisorId) return;
    try {
      await api.placements.assignSupervisor(placement.id, supervisorId);
      await queryClient.invalidateQueries({ queryKey: ["coordinatorPlacements"] });
      toast.success("Supervisor assigned.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to assign supervisor.");
    }
  };

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading placements…" />;
  if (error) {
    return (
      <PortalFrame role="coordinator">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load placements</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Placement>[] = [
    { key: "studentName", header: "Student", render: (row) => row.studentName },
    { key: "opportunityTitle", header: "Opportunity", render: (row) => row.opportunityTitle },
    { key: "organizationName", header: "Organization", render: (row) => row.organizationName },
    { key: "supervisorName", header: "Supervisor", render: (row) => row.supervisorName || "Not assigned" },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={(row.status && PLACEMENT_STATUS_TONE[row.status]) || "neutral"}>
          {humanize(row.status ?? "unknown")}
        </Badge>
      ),
    },
    { key: "startDate", header: "Start Date", render: (row) => formatDate(row.startDate), align: "center" },
    { key: "endDate", header: "End Date", render: (row) => formatDate(row.endDate), align: "center" },
    {
      key: "assignment",
      header: "Supervisor assignment",
      render: (row) =>
        row.supervisorId ? (
          <span>{row.supervisorName}</span>
        ) : (
          <div className="flex items-center gap-2">
            <select
              aria-label={`Supervisor for ${row.studentName}`}
              className="h-9 rounded-lg border border-border bg-surface px-2 text-sm text-text"
              value={selectedSupervisors[row.id] ?? ""}
              onChange={(event) =>
                setSelectedSupervisors((current) => ({
                  ...current,
                  [row.id]: event.target.value,
                }))
              }
            >
              <option value="">Select supervisor</option>
              {supervisors.map((supervisor) => (
                <option key={supervisor.id} value={supervisor.id}>
                  {supervisor.fullName}
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              size="sm"
              disabled={!selectedSupervisors[row.id]}
              onClick={() => assignSupervisor(row)}
            >
              Assign
            </Button>
          </div>
        ),
    },
  ];

  return (
    <PortalFrame role="coordinator">
      <div className="space-y-6">
        <PageHeader
          title="Placement Management"
          description="Create placements from approved applications and assign department supervisors."
          actions={
            <Button
              onClick={() => {
                setApplicationId(availableApplications[0]?.id ?? "");
                setCreateDialogOpen(true);
              }}
              disabled={!availableApplications.length}
            >
              Create placement
            </Button>
          }
        />

        <DataTable
          columns={columns}
          data={placements}
          keyFn={(row) => row.id}
          emptyTitle="No placements found"
          emptyDescription="No internship placements have been created."
        />

        <Dialog
          open={createDialogOpen}
          onClose={() => setCreateDialogOpen(false)}
          title="Create placement"
        >
          <div className="space-y-4">
            <FormField label="Approved application" required>
              <select
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text"
                value={applicationId}
                onChange={(event) => setApplicationId(event.target.value)}
                required
              >
                <option value="">Select an application</option>
                {availableApplications.map((application) => (
                  <option key={application.id} value={application.id}>
                    {application.studentName} — {application.opportunityTitle}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Start date" required>
              <Input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
              />
            </FormField>
            <FormField label="End date" required>
              <Input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                min={startDate || undefined}
                required
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                loading={isSaving}
                disabled={!applicationId || !startDate || !endDate || endDate <= startDate}
                onClick={createPlacement}
              >
                Create
              </Button>
            </div>
          </div>
        </Dialog>
      </div>
    </PortalFrame>
  );
}
