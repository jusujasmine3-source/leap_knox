"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Dialog } from "@/components/ui/Dialog";
import { FormField, Select, Textarea } from "@/components/ui/Input";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { formatDate, humanize } from "@/lib/utils/format";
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

export default function SupervisorReports() {
  const { user } = useAuth();
  const toast = useToast();
  const [reviewDialog, setReviewDialog] = useState(false);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState("");
  const [reviewDecision, setReviewDecision] = useState<"approved" | "revision_required" | "">("");
  const [isReviewing, setIsReviewing] = useState(false);

  const { data: reports = [], isLoading, error } = useQuery({
    queryKey: ["supervisorReports", user?.id],
    queryFn: () => api.reports.listForSupervisor(user!.id),
    enabled: !!user,
  });

  const pending = reports.filter((r) => r.status === "submitted" || r.status === "under_review");

  const columns: Column<InternshipReport>[] = [
    { key: "studentName", header: "Student", render: (row) => row.studentName },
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
    {
      key: "actions",
      header: "",
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setReviewId(row.id);
            setReviewDialog(true);
          }}
          disabled={row.status !== "submitted" && row.status !== "under_review"}
        >
          Review
        </Button>
      ),
      align: "center",
    },
  ];

  const onReview = async () => {
    if (!reviewId) return;
    setIsReviewing(true);
    try {
      if (!reviewDecision) return;
      await api.reports.review(user!.id, reviewId, reviewFeedback, reviewDecision);
      toast.success("Report reviewed successfully.");
      setReviewDialog(false);
      setReviewId(null);
      setReviewFeedback("");
      setReviewDecision("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to review report.");
    } finally {
      setIsReviewing(false);
    }
  };

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading reports…" />;
  if (error) {
    return (
      <PortalFrame role="supervisor">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load reports</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  return (
    <PortalFrame role="supervisor">
      <div className="space-y-6">
        <PageHeader
          title="Report Reviews"
          description="Review and provide feedback on submitted internship reports."
        />

        <DataTable
          columns={columns}
          data={pending}
          keyFn={(row) => row.id}
          emptyTitle="No reports to review"
          emptyDescription="All submitted reports have been reviewed."
        />

        <Dialog
          open={reviewDialog}
          onClose={() => {
            setReviewDialog(false);
            setReviewId(null);
            setReviewFeedback("");
            setReviewDecision("");
          }}
          title="Review Report"
        >
          <p className="text-sm text-text-muted mb-4">
            Choose the review outcome and provide feedback. The student will see both.
          </p>
          <FormField label="Decision" required>
            <Select value={reviewDecision} onChange={(event) => setReviewDecision(event.target.value as typeof reviewDecision)}>
              <option value="">Select a decision</option>
              <option value="approved">Approve</option>
              <option value="revision_required">Request revision</option>
            </Select>
          </FormField>
          <FormField label="Feedback" required hint="Enter your review comments.">
            <Textarea
              id="feedback"
              value={reviewFeedback}
              onChange={(e) => setReviewFeedback(e.target.value)}
              rows={4}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" size="sm" onClick={() => setReviewDialog(false)} disabled={isReviewing}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={onReview}
              loading={isReviewing}
              disabled={!reviewDecision || !reviewFeedback.trim()}
            >
              Submit Review
            </Button>
          </div>
        </Dialog>
      </div>
    </PortalFrame>
  );
}
