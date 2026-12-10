"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField, Textarea } from "@/components/ui/Input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { applicationSchema } from "@/lib/validation/schemas";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { ErrorState } from "@/components/ui/Feedback";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/components/providers/ToastProvider";
import type { Opportunity } from "@/lib/types/models";

export default function StudentApply() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const params = useParams<{ id: string }>();
  const opportunityId = params.id!;

  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.opportunities.get(opportunityId)
      .then((o) => { if (!cancelled) setOpportunity(o); })
      .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load opportunity."); })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, [opportunityId]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ coverLetter: string }>({
    resolver: zodResolver(applicationSchema),
    defaultValues: { coverLetter: "" },
  });

  const onSubmit = async (data: { coverLetter: string }) => {
    setIsSubmitting(true);
    try {
      await api.applications.create(user!.id, opportunityId, data.coverLetter);
      toast.success("Application submitted successfully.");
      router.push("/student/applications");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to submit application.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading opportunity…" />;
  if (error || !opportunity) {
    return (
      <PortalFrame role="student">
        <div className="flex min-h-screen items-center justify-center">
          <ErrorState
            title="Unable to load opportunity"
            description={error || "The opportunity could not be found."}
            onRetry={() => router.refresh()}
          />
        </div>
      </PortalFrame>
    );
  }

  if (opportunity.status !== "open" && opportunity.status !== "published") {
    return (
      <PortalFrame role="student">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Not Accepting Applications</h1>
            <p className="mt-2 text-sm text-text-muted">
              This opportunity is currently {opportunity.status} and is not open for applications.
            </p>
            <Button variant="outline" size="sm" onClick={() => router.back()}>
              Back to Opportunities
            </Button>
          </div>
        </div>
      </PortalFrame>
    );
  }

  return (
    <PortalFrame role="student">
      <div className="space-y-6 max-w-2xl">
        <PageHeader
          title="Apply for Internship"
          description={opportunity.description ?? "Description not provided."}
          actions={
            <Button variant="outline" size="sm" onClick={() => router.back()}>
              Back
            </Button>
          }
        />

        <Card>
          <CardHeader title={opportunity.title} />
          <CardBody className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-muted">Organization</span>
              <span className="text-sm font-medium text-text">{opportunity.organizationName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-muted">Location</span>
              <span className="text-sm text-text">{opportunity.location ?? "Not specified"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-muted">Sector</span>
              <span className="text-sm text-text">{opportunity.sector ?? "Not specified"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-muted">Positions Listed</span>
              <span className="text-sm font-medium text-text">
                {opportunity.positions ?? "Not specified"}
              </span>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4" noValidate>
              <FormField
                label="Cover Letter"
                error={errors.coverLetter?.message}
                required
                hint="Tell the organization why you are a good fit (minimum 20 characters)."
              >
                <Textarea id="coverLetter" rows={5} {...register("coverLetter")} />
              </FormField>
              <Button type="submit" loading={isSubmitting} className="w-full">
                Submit Application
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </PortalFrame>
  );
}