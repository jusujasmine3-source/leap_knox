"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Spinner } from "@/components/ui/Feedback";

export default function CoordinatorSupervision() {
  const { user } = useAuth();

  if (!user) return <Spinner label="Loading your portal…" />;

  return (
    <PortalFrame role="coordinator">
      <div className="space-y-6">
        <PageHeader
          title="Supervision Management"
          description="Supervision visits are unavailable in the protected database schema."
        />
        <div
          role="status"
          className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-text-muted"
        >
          Attendance records are separate from supervision visits and are not shown here.
          Visit tracking requires an approved database schema design.
        </div>
      </div>
    </PortalFrame>
  );
}
