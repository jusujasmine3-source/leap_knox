"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Feedback";
import { ROLE_LABELS } from "@/lib/types/models";

export default function AdminRoles() {
  const { user } = useAuth();

  const roles = [
    { id: "student", label: "Student", description: "Can apply to internships, submit reports, view placements and assessments." },
    { id: "coordinator", label: "LEAP Coordinator", description: "Manages students, applications, opportunities, placements, and organizations." },
    { id: "supervisor", label: "Academic Supervisor", description: "Supervises assigned students, records visits, reviews reports and assessments." },
    { id: "organization", label: "Host Organization", description: "Posts opportunities, reviews applications, manages assigned interns." },
    { id: "admin", label: "University Administrator", description: "Full system access: user management, departments, programmes, settings." },
  ];

  if (!user) return <Spinner label="Loading your portal…" />;

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="Roles & Permissions"
          description="Define and manage system roles and their capabilities."
        />

        <div className="grid gap-4 md:grid-cols-3">
          {roles.map((r) => (
            <Card key={r.id}>
              <CardHeader title={r.label} action={<Badge tone="info">{ROLE_LABELS[r.id as keyof typeof ROLE_LABELS]}</Badge>} />
              <CardBody>
                <p className="text-sm text-text-muted">{r.description}</p>
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">Role ID</span>
                  <span className="text-xs text-text-subtle">{r.id}</span>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>

        <div className="rounded-card border border-border bg-surface shadow-sm p-6">
          <h3 className="text-sm font-semibold text-text mb-3">Permission Notes</h3>
          <ul className="text-sm text-text-muted space-y-2 list-disc list-inside">
            <li>Role-based access is enforced by <code className="font-mono text-text">PortalFrame</code> and <code className="font-mono text-text">RouteGuard</code> on the client.</li>
            <li>Server-side permission enforcement is the backend&apos;s responsibility (Phase 3).</li>
            <li>Unauthenticated users are redirected to <code className="font-mono text-text">/login</code>.</li>
            <li>Users accessing a portal for the wrong role are redirected to their own portal.</li>
          </ul>
        </div>
      </div>
    </PortalFrame>
  );
}