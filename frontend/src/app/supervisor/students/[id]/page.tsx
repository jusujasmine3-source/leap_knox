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
import { useParams, useRouter } from "next/navigation";
import type { Student, InternshipReport } from "@/lib/types/models";

export default function SupervisorStudentDetails() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const studentId = params.id!;

  const [student, setStudent] = useState<Student | null>(null);
  const [reports, setReports] = useState<InternshipReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [s, r] = await Promise.all([
          api.students.get(studentId),
          api.reports.listForStudent(studentId),
        ]);
        if (!cancelled) {
          setStudent(s);
          setReports(r);
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load student details.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [studentId]);

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading student details…" />;
  if (error) {
    return (
      <PortalFrame role="supervisor">
        <div className="flex min-h-screen items-center justify-center">
          <ErrorState
            title="Student not found"
            description={error}
            onRetry={() => router.refresh()}
          />
        </div>
      </PortalFrame>
    );
  }

  const reportColumns: Column<InternshipReport>[] = [
    { key: "title", header: "Title", render: (row) => row.title },
    { key: "period", header: "Period", render: (row) => row.period },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={row.status === "reviewed" ? "success" : row.status === "submitted" ? "info" : "neutral"}>
          {(row.status ?? "unknown").replace(/_/g, " ")}
        </Badge>
      ),
    },
  ];

  return (
    <PortalFrame role="supervisor">
      <div className="space-y-6">
        <PageHeader
          title="Student Details"
          description="View the student's internship progress and reports."
          actions={
            <Button variant="outline" size="sm" onClick={() => router.back()}>
              Back to Students
            </Button>
          }
        />

        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader title="Student Information" />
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
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Programme</p>
                <p className="text-sm text-text">{student?.programme || "Not provided"}</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Supervision Visits Unavailable" />
            <CardBody>
              <p className="text-sm text-text-muted" role="status">
                The protected schema has no supervision-visit table. Attendance
                records are a separate workflow and are not shown as visits.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Reports" />
            <CardBody>
              <DataTable
                columns={reportColumns}
                data={reports}
                keyFn={(row) => row.id}
                emptyTitle="No reports submitted"
                emptyDescription="This student has not submitted any reports yet."
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </PortalFrame>
  );
}
