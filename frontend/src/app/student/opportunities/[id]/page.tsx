"use client";

export const dynamic = "force-dynamic";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { ErrorState } from "@/components/ui/Feedback";
import { formatDate } from "@/lib/utils/format";
import { humanize } from "@/lib/utils/format";
import { useParams, useRouter } from "next/navigation";

export default function StudentOpportunityDetails() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id!;

  const { data: opportunity, isLoading, error } = useQuery({
    queryKey: ["opportunity", id],
    queryFn: () => api.opportunities.get(id),
    enabled: !!id,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading opportunity…" />;
  if (error) {
    return (
      <PortalFrame role="student">
        <div className="flex min-h-screen items-center justify-center">
          <ErrorState
            title="Opportunity not found"
            description={error instanceof Error ? error.message : "The opportunity could not be loaded."}
            onRetry={() => router.refresh()}
          />
        </div>
      </PortalFrame>
    );
  }
  if (!opportunity) return <Spinner label="Loading opportunity…" />;

  return (
    <PortalFrame role="student">
      <div className="space-y-6">
        <PageHeader
          title="Opportunity Details"
          description={opportunity.description ?? "Description not provided."}
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.back()}
              >
                Back to Opportunities
              </Button>
              {(opportunity.status === "open" || opportunity.status === "published") && (
                <Button
                  size="sm"
                  onClick={() => {
                    router.push(`/student/opportunities/${id}/apply`);
                  }}
                >
                  Apply Now
                </Button>
              )}
            </div>
          }
        />

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader title="Overview" />
            <CardBody className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge tone="success">{humanize(opportunity.status ?? "unknown")}</Badge>
                <span className="ml-auto text-xs text-text-muted">
                  {opportunity.positions ?? "Not specified"} positions listed
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-text-muted">Organization</p>
                <p className="text-sm font-medium text-text">{opportunity.organizationName}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-text-muted">Location</p>
                <p className="text-sm text-text">{opportunity.location ?? "Not specified"}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-text-muted">Sector</p>
                <p className="text-sm text-text">{opportunity.sector ?? "Not specified"}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-text-muted">Deadline</p>
                <p className="text-sm text-text">{opportunity.deadline ? formatDate(opportunity.deadline) : "Not specified"}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-text-muted">Created</p>
                <p className="text-sm text-text-muted">{formatDate(opportunity.createdAt)}</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Description" />
            <CardBody>
              <p className="text-sm text-text">{opportunity.description}</p>
            </CardBody>
          </Card>

          {opportunity.status !== "open" && opportunity.status !== "published" ? (
            <Card>
              <CardHeader title="Application Status" />
              <CardBody className="flex flex-col items-center justify-center gap-3 py-8">
                <Badge tone="neutral">Not accepting applications</Badge>
                <p className="text-sm text-text-muted">
                  This opportunity is not currently open for applications.
                </p>
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>
    </PortalFrame>
  );
}