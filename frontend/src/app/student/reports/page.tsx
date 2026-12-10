"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { formatDate } from "@/lib/utils/format";
import { humanize } from "@/lib/utils/format";
import { Dialog } from "@/components/ui/Dialog";
import { FormField, Input, Textarea } from "@/components/ui/Input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { reportSchema } from "@/lib/validation/schemas";
import { useToast } from "@/components/providers/ToastProvider";
import type { InternshipReport, ReportStatus } from "@/lib/types/models";

const REPORT_STATUS_TONE: Partial<Record<ReportStatus, "neutral" | "info" | "warning" | "success">> = {
  draft: "neutral",
  submitted: "info",
  under_review: "warning",
  reviewed: "success",
  approved: "success",
  revision_required: "warning",
};

export default function StudentReports() {
  const { user } = useAuth();
  const toast = useToast();
  const [createDialog, setCreateDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<{
    placementId: string;
    title: string;
    period: string;
    content: string;
  }>({
    resolver: zodResolver(reportSchema),
    defaultValues: { placementId: "", title: "", period: "", content: "" },
  });

  const { data: reports = [], isLoading, error } = useQuery({
    queryKey: ["studentReports", user?.id],
    queryFn: () => api.reports.listForStudent(user!.id),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading reports…" />;
  if (error) {
    return (
      <PortalFrame role="student">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load reports</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<InternshipReport>[] = [
    { key: "title", header: "Title", render: (row) => row.title },
    { key: "period", header: "Period", render: (row) => row.period },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={(row.status && REPORT_STATUS_TONE[row.status]) || "neutral"}>
          {humanize(row.status ?? "unknown")}
        </Badge>
      ),
    },
    { key: "submittedAt", header: "Submitted", render: (row) => formatDate(row.submittedAt), align: "center" },
    { key: "feedback", header: "Feedback", render: (row) => row.feedback || "—" },
  ];

  const onSubmit = async (data: {
    placementId: string;
    title: string;
    period: string;
    content: string;
  }) => {
    setIsCreating(true);
    try {
      await api.reports.create(user!.id, {
        placementId: data.placementId,
        title: data.title,
        period: data.period,
        content: data.content,
      });
      toast.success("Report submitted successfully.");
      setCreateDialog(false);
      reset();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to submit report.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <PortalFrame role="student">
      <div className="space-y-6">
        <PageHeader
          title="Internship Reports"
          description="Submit and track your internship progress reports."
          actions={
            <Button
              size="sm"
              onClick={() => setCreateDialog(true)}
            >
              Submit Report
            </Button>
          }
        />

        <DataTable
          columns={columns}
          data={reports}
          keyFn={(row) => row.id}
          emptyTitle="No reports found"
          emptyDescription="You haven't submitted any internship reports yet."
        />

        <Dialog
          open={createDialog}
          onClose={() => {
            setCreateDialog(false);
            reset();
          }}
          title="Submit Internship Report"
        >
          <FormField
            label="Placement ID"
            error={errors.placementId?.message}
            required
          >
            <Input id="placementId" inputMode="numeric" placeholder="e.g. 12345" {...register("placementId")} />
          </FormField>
          <FormField label="Title" error={errors.title?.message} required>
            <Input id="title" {...register("title")} />
          </FormField>
          <FormField label="Report type or period" error={errors.period?.message} required>
            <Input id="period" placeholder="e.g. Monthly progress report" {...register("period")} />
          </FormField>
          <FormField label="Content" error={errors.content?.message} required hint="Minimum 20 characters.">
            <Textarea id="content" rows={4} {...register("content")} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setCreateDialog(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              onClick={handleSubmit(onSubmit)}
              loading={isCreating}
            >
              Submit Report
            </Button>
          </div>
        </Dialog>
      </div>
    </PortalFrame>
  );
}
