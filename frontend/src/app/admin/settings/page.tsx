"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/ui/Input";
import { POLICIES, hasUnconfirmedPolicy } from "@/lib/config/policies";
import { PolicyNote } from "@/components/ui/PolicyNote";
import { useToast } from "@/components/providers/ToastProvider";
import { Spinner } from "@/components/ui/Feedback";

export default function AdminSettings() {
  const { user } = useAuth();
  const toast = useToast();

  if (!user) return <Spinner label="Loading your portal…" />;

  const onSave = () => {
    toast.success("Settings saved successfully (demo).");
  };

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="System Settings"
          description="Configure university-wide system parameters and policies."
          actions={<PolicyNote label="Some policies are pending university confirmation" />}
        />

        <Card>
          <CardHeader title="Application Policy" />
          <CardBody className="space-y-4">
            <FormField label="Application Deadline (days)">
              <Input
                id="deadlineDays"
                type="number"
                defaultValue={POLICIES.applicationDeadlineDays.value}
              />
              <p className="text-xs text-text-muted">
                {POLICIES.applicationDeadlineDays.note}
              </p>
            </FormField>
            <FormField label="Minimum Internship Duration (weeks)">
              <Input
                id="minWeeks"
                type="number"
                defaultValue={POLICIES.minInternshipWeeks.value}
              />
              <p className="text-xs text-text-muted">
                {POLICIES.minInternshipWeeks.note}
              </p>
            </FormField>
            <div className="flex justify-end">
              <Button size="sm" onClick={onSave}>Save Policy Settings</Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Assessment Criteria" />
          <CardBody className="space-y-4">
            <p className="text-sm text-text-muted">
              Configure assessment criteria and their weightings. These values
              are used when computing overall assessment scores.
            </p>
            {POLICIES.assessmentCriteria.value.map((c) => (
              <div key={c.key} className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-text">{c.label}</span>
                <div className="flex items-center gap-2">
                  <Input
                    id={`weight-${c.key}`}
                    type="number"
                    defaultValue={c.weight}
                    className="w-16 h-8"
                  />
                  <span className="text-xs text-text-muted">%</span>
                </div>
              </div>
            ))}
            <p className="text-xs text-text-muted">
              {POLICIES.assessmentCriteria.note}
            </p>
            <div className="flex justify-end">
              <Button size="sm" onClick={onSave}>Save Assessment Criteria</Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Grading Scale" />
          <CardBody className="space-y-4">
            <p className="text-sm text-text-muted">
              Define letter grade boundaries for assessment scores.
            </p>
            {POLICIES.gradingScale.value.map((g) => (
              <div key={g.label} className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-text">
                  {g.label} — {g.descriptor} (min {g.min})
                </span>
                <span className="text-xs text-text-muted">Placeholder</span>
              </div>
            ))}
            <p className="text-xs text-text-muted">
              {POLICIES.gradingScale.note}
            </p>
          </CardBody>
        </Card>

        <div className="rounded-card border border-border bg-surface shadow-sm p-6">
          <h3 className="text-sm font-semibold text-text mb-3">Policy Confirmation Status</h3>
          <p className="text-sm text-text-muted">
            {hasUnconfirmedPolicy()
              ? "Some university policies are still unconfirmed placeholders. These must be reviewed and confirmed by the university before production deployment."
              : "All policies have been confirmed."}
          </p>
        </div>
      </div>
    </PortalFrame>
  );
}