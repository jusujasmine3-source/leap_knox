"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Dialog } from "@/components/ui/Dialog";
import { FormField, Input, Textarea } from "@/components/ui/Input";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { useToast } from "@/components/providers/ToastProvider";
import type { Placement } from "@/lib/types/models";

export default function SupervisorAssessments() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [assessDialog, setAssessDialog] = useState(false);
  const [selectedPlacement, setSelectedPlacement] = useState<Placement | null>(null);
  const [evaluationType, setEvaluationType] = useState("Internship evaluation");
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [strengths, setStrengths] = useState("");
  const [weaknesses, setWeaknesses] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const { data: placements = [], isLoading, error } = useQuery({
    queryKey: ["supervisorPlacements", user?.id],
    queryFn: () => api.placements.listForSupervisor(user!.id),
    enabled: !!user,
  });

  const { data: assessments = [] } = useQuery({
    queryKey: ["supervisorAssessments", user?.id],
    queryFn: () => api.assessments.listForSupervisor(user!.id),
    enabled: !!user,
  });

  const assessmentMap = new Map(assessments.map((a) => [a.placementId, a]));

  const openAssessment = (placement: Placement) => {
    const existing = assessmentMap.get(placement.id);
    setSelectedPlacement(placement);
    setEvaluationType(existing?.evaluationType ?? "Internship evaluation");
    setScore(existing?.overallScore == null ? "" : String(existing.overallScore));
    setFeedback(existing?.comments ?? existing?.feedback ?? "");
    setStrengths(existing?.strengths ?? "");
    setWeaknesses(existing?.weaknesses ?? "");
    setRecommendations(existing?.recommendations ?? "");
    setAssessDialog(true);
  };

  const columns: Column<Placement>[] = [
    { key: "studentName", header: "Student", render: (row) => row.studentName },
    { key: "opportunityTitle", header: "Internship", render: (row) => row.opportunityTitle },
    {
      key: "status",
      header: "Assessment",
      render: (row) => {
        const existing = assessmentMap.get(row.id);
        return (
          <div className="flex items-center justify-center gap-2">
            {existing && (
              <Badge tone="success">
                {existing.overallScore == null
                  ? "Completed"
                  : `Completed (${existing.overallScore} / 100)`}
              </Badge>
            )}
            <Button variant="outline" size="sm" onClick={() => openAssessment(row)}>
              {existing ? "Edit" : "Assess"}
            </Button>
          </div>
        );
      },
    },
  ];

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading assessments…" />;
  if (error) {
    return (
      <PortalFrame role="supervisor">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load assessments</h1>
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
          title="Student Assessments"
          description="Record the evaluation fields supported by the existing database."
        />

        <DataTable
          columns={columns}
          data={placements}
          keyFn={(row) => row.id}
          emptyTitle="No placements to assess"
          emptyDescription="You have no assigned placements requiring assessment."
        />

        <Dialog
          open={assessDialog}
          onClose={() => {
            setAssessDialog(false);
            setSelectedPlacement(null);
          }}
          title={`Assess: ${selectedPlacement?.studentName}`}
        >
          {!selectedPlacement ? null : (
            <div className="space-y-4">
              <p className="text-sm text-text-muted">
                The current database stores one overall score and narrative feedback,
                not criterion-level scores.
              </p>
              <FormField label="Evaluation type" required>
                <Input
                  id="evaluation-type"
                  value={evaluationType}
                  onChange={(event) => setEvaluationType(event.target.value)}
                />
              </FormField>
              <FormField label="Overall score" hint="Optional; enter a value from 0 to 100.">
                <Input
                  id="evaluation-score"
                  type="number"
                  min="0"
                  max="100"
                  value={score}
                  onChange={(event) => setScore(event.target.value)}
                />
              </FormField>
              <FormField label="Strengths">
                <Textarea id="evaluation-strengths" rows={2} value={strengths} onChange={(event) => setStrengths(event.target.value)} />
              </FormField>
              <FormField label="Areas for improvement">
                <Textarea id="evaluation-weaknesses" rows={2} value={weaknesses} onChange={(event) => setWeaknesses(event.target.value)} />
              </FormField>
              <FormField label="Recommendations">
                <Textarea id="evaluation-recommendations" rows={2} value={recommendations} onChange={(event) => setRecommendations(event.target.value)} />
              </FormField>
              <FormField label="Comments">
                <Textarea
                  id="assessment-comments"
                  rows={3}
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                />
              </FormField>
              <div className="flex justify-end pt-4">
                <Button variant="outline" size="sm" onClick={() => setAssessDialog(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  loading={isSaving}
                  onClick={async () => {
                    if (!selectedPlacement) return;
                    setIsSaving(true);
                    try {
                      const input = {
                        placementId: selectedPlacement.id,
                        evaluationType,
                        overallScore: score === "" ? null : Number(score),
                        strengths,
                        weaknesses,
                        recommendations,
                        comments: feedback,
                      };
                      const existing = assessmentMap.get(selectedPlacement.id);
                      if (existing) {
                        await api.assessments.update(user!.id, existing.id, input);
                      } else {
                        await api.assessments.create(user!.id, input);
                      }
                      await queryClient.invalidateQueries({
                        queryKey: ["supervisorAssessments", user!.id],
                      });
                      toast.success(existing ? "Assessment updated." : "Assessment saved.");
                      setAssessDialog(false);
                      setSelectedPlacement(null);
                      setEvaluationType("Internship evaluation");
                      setScore("");
                      setFeedback("");
                      setStrengths("");
                      setWeaknesses("");
                      setRecommendations("");
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Unable to save assessment.");
                    } finally {
                      setIsSaving(false);
                    }
                  }}
                >
                  Save Assessment
                </Button>
              </div>
            </div>
          )}
        </Dialog>
      </div>
    </PortalFrame>
  );
}
