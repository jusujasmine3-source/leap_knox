"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input, FormField } from "@/components/ui/Input";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import type { AnyUser } from "@/lib/types/models";
import { formatDate } from "@/lib/utils/format";
import { useToast } from "@/components/providers/ToastProvider";

export default function AdminCoordinators() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("");

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ["adminUsers"],
    queryFn: () => api.admin.listUsers(),
    enabled: !!user,
  });

  const coordinators = users.filter((u) => u.role === "coordinator");

  const createMutation = useMutation({
    mutationFn: (input: {
      email: string;
      password: string;
      fullName: string;
      department?: string;
    }) => api.admin.createCoordinator(input),
    onSuccess: () => {
      toast.success("Coordinator account created successfully.");
      setEmail("");
      setPassword("");
      setFullName("");
      setDepartment("");
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Unable to create coordinator.");
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      email,
      password,
      fullName,
      department: department || undefined,
    });
  };

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading coordinators…" />;
  if (error) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load coordinators</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<AnyUser>[] = [
    { key: "fullName", header: "Name", render: (row) => `${row.firstName} ${row.lastName}` },
    { key: "email", header: "Email", render: (row) => row.email },
    {
      key: "active",
      header: "Status",
      render: (row) => (
        <Badge tone={row.active ? "success" : "neutral"}>
          {row.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    { key: "createdAt", header: "Created", render: (row) => formatDate(row.createdAt), align: "center" },
  ];

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="Coordinator Management"
          description="Provision LEAP coordinator accounts and assign them to departments."
        />

        <div className="rounded-lg border border-border bg-surface shadow-sm">
          <div className="border-b border-border px-6 py-5">
            <h3 className="text-sm font-semibold text-text">Create Coordinator</h3>
            <p className="mt-0.5 text-xs text-text-muted">
              New coordinator accounts are approved immediately. Department scope controls which students they can review.
            </p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4 px-6 py-5">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Full Name" htmlFor="fullName" required>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Samuel Conteh"
                  required
                />
              </FormField>
              <FormField label="Email" htmlFor="email" required>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="coordinator@leap-university.edu"
                  required
                />
              </FormField>
              <FormField label="Password" htmlFor="password" required>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Strong temporary password"
                  required
                />
              </FormField>
              <FormField label="Department" htmlFor="department" hint="Coordinator can only approve students in this department.">
                <Input
                  id="department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Software Engineering"
                />
              </FormField>
            </div>
            <Button type="submit" loading={createMutation.isPending} disabled={createMutation.isPending}>
              Create Coordinator
            </Button>
          </form>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-text">Existing Coordinators ({coordinators.length})</h3>
          <DataTable
            columns={columns}
            data={coordinators}
            keyFn={(row) => row.id}
            emptyTitle="No coordinators yet"
            emptyDescription="Create your first coordinator using the form above."
          />
        </div>
      </div>
    </PortalFrame>
  );
}
