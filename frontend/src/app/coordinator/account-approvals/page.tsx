"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Spinner } from "@/components/ui/Feedback";
import { useToast } from "@/components/providers/ToastProvider";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Student } from "@/lib/types/models";

type Decision = "approved" | "rejected";

export default function CoordinatorAccountApprovals() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: students = [], isLoading, error } = useQuery({
    queryKey: ["coordinatorAccountApprovals", user?.id],
    queryFn: () => api.accountApprovals.listPending(user!.id),
    enabled: !!user,
  });

  const decide = async () => {
    if (!user || !selectedStudent || !decision) return;
    setIsSubmitting(true);
    try {
      await api.accountApprovals.decide(user.id, selectedStudent.id, decision);
      await queryClient.invalidateQueries({
        queryKey: ["coordinatorAccountApprovals", user.id],
      });
      await queryClient.invalidateQueries({ queryKey: ["coordinatorDashboard"] });
      toast.success(`Account ${decision}.`);
      setSelectedStudent(null);
      setDecision(null);
    } catch (submitError) {
      toast.error(
        submitError instanceof Error
          ? submitError.message
          : "Unable to review this account.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: Column<Student>[] = [
    { key: "fullName", header: "Student", render: (student) => student.fullName ?? `${student.firstName} ${student.lastName}` },
    { key: "studentNumber", header: "Student No.", render: (student) => student.studentNumber },
    { key: "department", header: "Department", render: (student) => student.department || "Not provided" },
    { key: "programme", header: "Programme", render: (student) => student.programme || "Not provided" },
    {
      key: "actions",
      header: "Decision",
      render: (student) => (
        <div className="flex justify-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              setSelectedStudent(student);
              setDecision("approved");
            }}
          >
            Approve
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedStudent(student);
              setDecision("rejected");
            }}
          >
            Reject
          </Button>
        </div>
      ),
      align: "center",
    },
  ];

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading pending account approvals…" />;
  if (error) {
    return (
      <PortalFrame role="coordinator">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load account approvals</h1>
            <p className="mt-2 text-sm text-text-muted">
              {error instanceof Error ? error.message : "An unexpected error occurred."}
            </p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  return (
    <PortalFrame role="coordinator">
      <div className="space-y-6">
        <PageHeader
          title="Account Approvals"
          description="Review pending student accounts within your configured department."
        />
        <DataTable
          columns={columns}
          data={students}
          keyFn={(student) => student.id}
          emptyTitle="No pending student accounts"
          emptyDescription="There are no pending student registrations in your department."
        />
        <ConfirmDialog
          open={!!selectedStudent && !!decision}
          onClose={() => {
            setSelectedStudent(null);
            setDecision(null);
          }}
          onConfirm={decide}
          title="Review student account"
          message={`Are you sure you want to ${decision} ${selectedStudent?.fullName ?? "this account"}?`}
          confirmLabel={decision === "approved" ? "Approve" : "Reject"}
          confirmVariant={decision === "rejected" ? "danger" : "primary"}
          loading={isSubmitting}
        />
      </div>
    </PortalFrame>
  );
}
