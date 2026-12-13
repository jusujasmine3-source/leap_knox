"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Spinner } from "@/components/ui/Feedback";

export default function OrganizationApplications() {
  const { user } = useAuth();

  if (!user || user.role !== "organization") return <Spinner label="Loading your portal…" />;

  return (
    <PortalFrame role="organization">
      <div className="space-y-6">
        <PageHeader
          title="Application Reviews"
          description="Review applications submitted to your organization's opportunities."
        />
        <div className="rounded-lg border border-border bg-surface p-8 text-center">
          <h3 className="text-lg font-medium text-text">Application reviews not available</h3>
          <p className="mt-2 text-sm text-text-muted">
            This feature requires backend support for organization users to view applications.
            Please contact your system administrator.
          </p>
        </div>
      </div>
    </PortalFrame>
  );
}
