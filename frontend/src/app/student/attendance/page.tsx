"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { formatDate } from "@/lib/utils/format";
import type { AttendanceRecord } from "@/lib/types/models";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

const STATUS_TONE: Record<string, "success" | "warning" | "danger" | "info"> = {
  present: "success",
  absent: "danger",
  late: "warning",
  excused: "info",
};

export default function StudentAttendance() {
  const { user } = useAuth();

  const { data: attendance = [], isLoading, error } = useQuery({
    queryKey: ["studentAttendance", user?.id],
    queryFn: () => api.attendance.list(),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading attendance…" />;
  if (error) {
    return (
      <PortalFrame role="student">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load attendance</h1>
            <p className="mt-2 text-sm text-text-muted">
              {errorMessage(error, "An unexpected error occurred.")}
            </p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<AttendanceRecord>[] = [
    { key: "studentName", header: "Student", render: (row) => row.studentName },
    {
      key: "attendanceDate",
      header: "Date",
      render: (row) => formatDate(row.attendanceDate),
      align: "center",
    },
    { key: "checkIn", header: "Check-in", render: (row) => row.checkIn ?? "—", align: "center" },
    { key: "checkOut", header: "Check-out", render: (row) => row.checkOut ?? "—", align: "center" },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={STATUS_TONE[row.status] ?? "neutral"}>
          {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
        </Badge>
      ),
    },
    { key: "remarks", header: "Remarks", render: (row) => row.remarks ?? "—" },
    { key: "recordedById", header: "Recorded By", render: (row) => row.recordedById ?? "—", align: "center" },
  ];

  return (
    <PortalFrame role="student">
      <div className="space-y-6">
        <PageHeader
          title="My Attendance"
          description="View your internship attendance records."
        />

        {error && (
          <div className="rounded-lg bg-danger-bg border border-danger/20 px-4 py-3 text-sm text-danger-text">
            {errorMessage(error, "Failed to load attendance records.")}
          </div>
        )}

        <DataTable
          columns={columns}
          data={attendance}
          keyFn={(row) => row.id}
          emptyTitle="No attendance records found"
          emptyDescription="No attendance has been recorded for you yet."
        />
      </div>
    </PortalFrame>
  );
}
