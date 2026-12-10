"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Spinner } from "@/components/ui/Feedback";

export default function SupervisorVisits() {
  const { user } = useAuth();

  if (!user) return <Spinner label="Loading your portal…" />;

  return (
    <PortalFrame role="supervisor">
      <div className="space-y-6">
        <PageHeader
          title="Internship Visits"
          description="Supervision visits are not currently supported by the protected database schema."
        />
        <div
          role="status"
          className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-text-muted"
        >
          Attendance records are available as a separate concept; they are not used
          as supervision visits. Visit tracking remains unavailable pending an
          approved schema design.
        </div>
      </div>
    </PortalFrame>
  );
}
