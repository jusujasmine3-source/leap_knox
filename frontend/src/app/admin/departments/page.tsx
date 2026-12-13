"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input, FormField } from "@/components/ui/Input";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { useToast } from "@/components/providers/ToastProvider";

interface Department {
  id: string;
  name: string;
  code: string;
  created_at?: string | null | undefined;
}

export default function AdminDepartments() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  const { data: departments = [], isLoading, error } = useQuery({
    queryKey: ["adminDepartments"],
    queryFn: () => api.admin.departments(),
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: (input: { name: string; code: string }) => api.admin.createDepartment?.(input) ?? Promise.reject(new Error("Not implemented")),
    onSuccess: () => {
      toast.success("Department created successfully.");
      setName("");
      setCode("");
      queryClient.invalidateQueries({ queryKey: ["adminDepartments"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Unable to create department.");
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code) return;
    createMutation.mutate({ name, code });
  };

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading departments…" />;
  if (error) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load departments</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<Department>[] = [
    { key: "name", header: "Name", render: (row) => row.name },
    { key: "code", header: "Code", render: (row) => <code className="text-sm bg-muted px-1.5 rounded">{row.code}</code> },
    { key: "created_at", header: "Created", render: (row) => row.created_at ?? "N/A", align: "center" },
  ];

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="Department Management"
          description="Manage academic departments for coordinator scoping and student assignment."
        />

        <div className="rounded-lg border border-border bg-surface shadow-sm">
          <div className="border-b border-border px-6 py-5">
            <h3 className="text-sm font-semibold text-text">Create Department</h3>
            <p className="mt-0.5 text-xs text-text-muted">
              Departments are used to scope coordinator permissions and student assignments.
            </p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4 px-6 py-5">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Name" htmlFor="name" required>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Software Engineering"
                  required
                />
              </FormField>
              <FormField label="Code" htmlFor="code" required>
                <Input
                  id="code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. SE"
                  required
                  maxLength={10}
                />
              </FormField>
            </div>
            <Button type="submit" loading={createMutation.isPending} disabled={createMutation.isPending}>
              Create Department
            </Button>
          </form>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-text">Departments ({departments.length})</h3>
          <DataTable
            columns={columns}
            data={departments}
            keyFn={(row) => row.id}
            emptyTitle="No departments yet"
            emptyDescription="Create your first department using the form above."
          />
        </div>
      </div>
    </PortalFrame>
  );
}