"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import type { Student } from "@/lib/types/models";

export default function CoordinatorStudents() {
  const { user } = useAuth();

  const { data: students = [], isLoading, error } = useQuery({
    queryKey: ["coordinatorStudents"],
    queryFn: () => api.students.list(),
    enabled: !!user,
  });

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading students…" />;
  if (error) {
    return (
      <PortalFrame role="coordinator">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load students</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Student>[] = [
    { key: "firstName", header: "First Name", render: (row) => row.firstName },
    { key: "lastName", header: "Last Name", render: (row) => row.lastName },
    { key: "email", header: "Email", render: (row) => row.email },
    { key: "studentNumber", header: "Student No.", render: (row) => row.studentNumber },
    {
      key: "academicLevel",
      header: "Level",
      render: (row) => row.academicLevel || row.yearOfStudy || "Not provided",
    },
    {
      key: "active",
      header: "Status",
      render: (row) => (
        <Badge tone={row.active ? "success" : "neutral"}>
          {row.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  return (
    <PortalFrame role="coordinator">
      <div className="space-y-6">
        <PageHeader
          title="Student Management"
          description="View and manage all registered students."
        />

        <DataTable
          columns={columns}
          data={students}
          keyFn={(row) => row.id}
          emptyTitle="No students found"
          emptyDescription="No students are registered in the system."
        />
      </div>
    </PortalFrame>
  );
}
