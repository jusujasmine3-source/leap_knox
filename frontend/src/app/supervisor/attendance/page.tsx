"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { formatDate } from "@/lib/utils/format";
import { Dialog } from "@/components/ui/Dialog";
import { FormField, Input, Select } from "@/components/ui/Input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/components/providers/ToastProvider";
import type { AttendanceRecord, AttendanceStatus } from "@/lib/types/models";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

const attendanceSchema = z.object({
  placementId: z.string().regex(/^[1-9]\d*$/, "Enter a valid placement ID."),
  attendanceDate: z.string().min(1, "Date is required."),
  checkIn: z.string().optional().nullable(),
  checkOut: z.string().optional().nullable(),
  status: z.enum(["present", "absent", "late", "excused"]),
  remarks: z.string().optional().nullable(),
});

type AttendanceFormValues = z.infer<typeof attendanceSchema>;

const STATUS_TONE: Record<AttendanceStatus, "success" | "warning" | "danger" | "info"> = {
  present: "success",
  absent: "danger",
  late: "warning",
  excused: "info",
};

export default function SupervisorAttendance() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [createDialog, setCreateDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<AttendanceFormValues>({
    resolver: zodResolver(attendanceSchema),
    defaultValues: {
      placementId: "",
      attendanceDate: "",
      checkIn: null,
      checkOut: null,
      status: "present",
      remarks: null,
    },
  });

  const { data: attendance = [], isLoading, error } = useQuery({
    queryKey: ["supervisorAttendance", user?.id],
    queryFn: () => api.attendance.list(),
    enabled: !!user,
  });

  const onSubmit = async (data: AttendanceFormValues) => {
    setIsCreating(true);
    try {
      await api.attendance.create({
        placementId: data.placementId,
        attendanceDate: data.attendanceDate,
        checkIn: data.checkIn,
        checkOut: data.checkOut,
        status: data.status,
        remarks: data.remarks,
      });
      toast.success("Attendance recorded successfully.");
      setCreateDialog(false);
      reset();
      void queryClient.invalidateQueries({ queryKey: ["supervisorAttendance", user?.id] });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to record attendance.");
    } finally {
      setIsCreating(false);
    }
  };

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading attendance…" />;
  if (error) {
    return (
      <PortalFrame role="supervisor">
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
    { key: "createdAt", header: "Recorded", render: (row) => formatDate(row.createdAt), align: "center" },
  ];

  return (
    <PortalFrame role="supervisor">
      <div className="space-y-6">
        <PageHeader
          title="Record Attendance"
          description="Record attendance for your assigned placements."
          actions={
            <Button size="sm" onClick={() => setCreateDialog(true)}>
              Record Attendance
            </Button>
          }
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
          emptyDescription="No attendance has been recorded for your placements yet."
        />

        <Dialog
          open={createDialog}
          onClose={() => {
            setCreateDialog(false);
            reset();
          }}
          title="Record Attendance"
          maxWidth="lg"
        >
          <FormField
            label="Placement ID"
            error={errors.placementId?.message}
            required
          >
            <Input
              id="placementId"
              inputMode="numeric"
              placeholder="e.g. 12345"
              {...register("placementId")}
            />
          </FormField>
          <FormField label="Date" error={errors.attendanceDate?.message} required>
            <Input id="attendanceDate" type="date" {...register("attendanceDate")} />
          </FormField>
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Check-in" error={errors.checkIn?.message}>
              <Input
                id="checkIn"
                type="time"
                placeholder="e.g. 09:00"
                {...register("checkIn")}
              />
            </FormField>
            <FormField label="Check-out" error={errors.checkOut?.message}>
              <Input
                id="checkOut"
                type="time"
                placeholder="e.g. 17:00"
                {...register("checkOut")}
              />
            </FormField>
          </div>
          <FormField label="Status" error={errors.status?.message} required>
            <Select {...register("status")}>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="excused">Excused</option>
            </Select>
          </FormField>
          <FormField label="Remarks" error={errors.remarks?.message}>
            <Input id="remarks" placeholder="Optional remarks" {...register("remarks")} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setCreateDialog(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              onClick={handleSubmit(onSubmit)}
              loading={isCreating}
            >
              Record
            </Button>
          </div>
        </Dialog>
      </div>
    </PortalFrame>
  );
}