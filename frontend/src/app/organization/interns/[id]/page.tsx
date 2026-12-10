"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Feedback";
import { ErrorState } from "@/components/ui/Feedback";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/utils/format";
import { useParams, useRouter } from "next/navigation";
import type { Student, Placement } from "@/lib/types/models";

export default function OrganizationInternDetails() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const studentId = params.id!;

  const [student, setStudent] = useState<Student | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [s, p] = await Promise.all([
          api.students.get(studentId),
          api.placements.listForStudent(studentId),
        ]);
        if (!cancelled) {
          setStudent(s);
          const orgId = user && user.role === "organization" ? user.organizationProfileId : null;
          setPlacements(p.filter((pl) => pl.organizationProfileId === orgId));
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load intern details.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [studentId, user]);

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading intern details…" />;
  if (error) {
    return (
      <PortalFrame role="organization">
        <div className="flex min-h-screen items-center justify-center">
          <ErrorState
            title="Intern not found"
            description={error}
            onRetry={() => router.refresh()}
          />
        </div>
      </PortalFrame>
    );
  }

  const placementColumns: Column<Placement>[] = [
    { key: "opportunityTitle", header: "Internship", render: (row) => row.opportunityTitle },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={row.status === "active" ? "success" : "neutral"}>
          {(row.status ?? "unknown").replace(/_/g, " ")}
        </Badge>
      ),
    },
    { key: "startDate", header: "Start Date", render: (row) => formatDate(row.startDate), align: "center" },
    { key: "endDate", header: "End Date", render: (row) => formatDate(row.endDate), align: "center" },
  ];

  return (
    <PortalFrame role="organization">
      <div className="space-y-6">
        <PageHeader
          title="Intern Details"
          description="View the intern's information and placement at your organization."
          actions={
            <Button variant="outline" size="sm" onClick={() => router.back()}>
              Back to Interns
            </Button>
          }
        />

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader title="Intern Information" />
            <CardBody className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white text-lg font-semibold">
                  {student?.firstName?.charAt(0) || "?"}{student?.lastName?.charAt(0) || "?"}
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-text">{student?.firstName} {student?.lastName}</h2>
                  <p className="text-sm text-text-muted">{student?.email}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Student Number</p>
                <p className="text-sm text-text">{student?.studentNumber}</p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Level</p>
                <p className="text-sm text-text">{student?.academicLevel || student?.yearOfStudy || "Not provided"}</p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Department</p>
                <p className="text-sm text-text">{student?.department || "Not provided"}</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Placement at Your Organization" />
            <CardBody>
              <DataTable
                columns={placementColumns}
                data={placements}
                keyFn={(row) => row.id}
                emptyTitle="No placement found"
                emptyDescription="This intern has no placement record at your organization."
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </PortalFrame>
  );
}
