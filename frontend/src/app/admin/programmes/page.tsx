"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input, FormField, Select } from "@/components/ui/Input";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { useToast } from "@/components/providers/ToastProvider";

interface Programme {
  id: string;
  department_id: string;
  department_name: string;
  name: string;
  code: string;
  duration_months: number;
  created_at?: string | null | undefined;
}

interface Department {
  id: string;
  name: string;
  code: string;
}

export default function AdminProgrammes() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [durationMonths, setDurationMonths] = useState(24);

  const { data: programmes = [], isLoading: programmesLoading, error: programmesError } = useQuery({
    queryKey: ["adminProgrammes"],
    queryFn: () => api.admin.programmes(),
    enabled: !!user,
  });

  const { data: departments = [], isLoading: departmentsLoading } = useQuery<Department[]>({
    queryKey: ["adminDepartments"],
    queryFn: () => api.admin.departments(),
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: (input: { name: string; code: string; department_id: string; duration_months: number }) =>
      api.admin.createProgramme?.(input) ?? Promise.reject(new Error("Not implemented")),
    onSuccess: () => {
      toast.success("Programme created successfully.");
      setName("");
      setCode("");
      setDepartmentId("");
      setDurationMonths(24);
      queryClient.invalidateQueries({ queryKey: ["adminProgrammes"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Unable to create programme.");
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code || !departmentId) return;
    createMutation.mutate({ name, code, department_id: departmentId, duration_months: durationMonths });
  };

  if (!user) return <Spinner label="Loading your portal…" />;
  if (programmesLoading || departmentsLoading) return <Spinner label="Loading…" />;
  if (programmesError) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load programmes</h1>
            <p className="mt-2 text-sm text-text-muted">{programmesError instanceof Error ? programmesError.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Programme>[] = [
    { key: "name", header: "Name", render: (row) => row.name },
    { key: "code", header: "Code", render: (row) => <code className="text-sm bg-muted px-1.5 rounded">{row.code}</code> },
    { key: "department_name", header: "Department", render: (row) => <Badge tone="info">{row.department_name}</Badge> },
    { key: "duration_months", header: "Duration", render: (row) => `${row.duration_months} months`, align: "center" },
    { key: "created_at", header: "Created", render: (row) => row.created_at ?? "N/A", align: "center" },
  ];

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="Programme Management"
          description="Manage academic programmes linked to departments."
        />

        <div className="rounded-lg border border-border bg-surface shadow-sm">
          <div className="border-b border-border px-6 py-5">
            <h3 className="text-sm font-semibold text-text">Create Programme</h3>
            <p className="mt-0.5 text-xs text-text-muted">
              Programmes are linked to departments and define the academic courses students can enroll in.
            </p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4 px-6 py-5">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Name" htmlFor="name" required>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Bachelor of Computer Science"
                  required
                />
              </FormField>
              <FormField label="Code" htmlFor="code" required>
                <Input
                  id="code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. BCS"
                  required
                  maxLength={10}
                />
              </FormField>
              <FormField label="Department" htmlFor="departmentId" required>
                <Select
                  id="departmentId"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  required
                >
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Duration (months)" htmlFor="durationMonths" required>
                <Input
                  id="durationMonths"
                  type="number"
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(Number(e.target.value))}
                  min={1}
                  max={120}
                  required
                />
              </FormField>
            </div>
            <Button type="submit" loading={createMutation.isPending} disabled={createMutation.isPending}>
              Create Programme
            </Button>
          </form>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-text">Programmes ({programmes.length})</h3>
          <DataTable
            columns={columns}
            data={programmes}
            keyFn={(row) => row.id}
            emptyTitle="No programmes yet"
            emptyDescription="Create your first programme using the form above."
          />
        </div>
      </div>
    </PortalFrame>
  );
}