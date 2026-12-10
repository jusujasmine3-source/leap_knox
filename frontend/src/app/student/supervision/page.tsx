"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Spinner } from "@/components/ui/Feedback";

export default function StudentSupervision() {
  const { user } = useAuth();

  if (!user) return <Spinner label="Loading your portal…" />;

  return (
    <PortalFrame role="student">
      <div className="space-y-6">
        <PageHeader
          title="Supervision Records"
          description="Supervision visits are unavailable in the protected database schema."
        />
        <div
          role="status"
          className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-text-muted"
        >
          Attendance records are separate from supervision visits. Visit history
          requires an approved database schema design.
        </div>
      </div>
    </PortalFrame>
  );
}
