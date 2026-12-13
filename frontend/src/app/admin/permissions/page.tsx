"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input, FormField, Select } from "@/components/ui/Input";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Badge } from "@/components/ui/Badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import type { CoordinatorPermissionAssignment, GrantPermissionInput, Permission } from "@/lib/types/models";
import { formatDate } from "@/lib/utils/format";
import { useToast } from "@/components/providers/ToastProvider";

export default function AdminCoordinatorPermissions() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [selectedAssignment, setSelectedAssignment] = useState<CoordinatorPermissionAssignment | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Form state for granting permissions
  const [coordinatorId, setCoordinatorId] = useState("");
  const [permissionCode, setPermissionCode] = useState("");
  const [department, setDepartment] = useState("");

  const { data: assignments = [], isLoading: assignmentsLoading, error: assignmentsError } = useQuery({
    queryKey: ["adminCoordinatorPermissions"],
    queryFn: () => api.admin.listCoordinatorPermissions(),
    enabled: !!user,
  });

  const { data: permissions = [], isLoading: permissionsLoading } = useQuery({
    queryKey: ["adminPermissions"],
    queryFn: () => api.admin.listPermissions(),
    enabled: !!user,
  });

  const { data: allUsers = [], isLoading: usersLoading } = useQuery({
    queryKey: ["adminUsers"],
    queryFn: () => api.admin.listUsers(),
    enabled: !!user,
  });

  const coordinators = allUsers.filter((u) => u.role === "coordinator");

  const grantMutation = useMutation({
    mutationFn: (input: GrantPermissionInput) => api.admin.grantCoordinatorPermission(input),
    onSuccess: () => {
      toast.success("Permission granted successfully.");
      setCoordinatorId("");
      setPermissionCode("");
      setDepartment("");
      queryClient.invalidateQueries({ queryKey: ["adminCoordinatorPermissions"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Unable to grant permission.");
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => api.admin.revokeCoordinatorPermission(id),
    onSuccess: () => {
      toast.success("Permission revoked successfully.");
      setDeleteDialogOpen(false);
      setSelectedAssignment(null);
      queryClient.invalidateQueries({ queryKey: ["adminCoordinatorPermissions"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Unable to revoke permission.");
    },
  });

  const onGrant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coordinatorId || !permissionCode) return;
    grantMutation.mutate({
      coordinatorId,
      permissionCode,
      department: department || undefined,
    });
  };

  const onConfirmRevoke = () => {
    if (selectedAssignment) {
      revokeMutation.mutate(selectedAssignment.id);
    }
  };

  const columns: Column<CoordinatorPermissionAssignment>[] = [
    { key: "coordinatorEmail", header: "Coordinator", render: (row) => row.coordinatorEmail ?? "Unknown" },
    { key: "permissionName", header: "Permission", render: (row) => row.permissionName },
    { key: "permissionCode", header: "Code", render: (row) => <code className="text-xs bg-muted px-1 rounded">{row.permissionCode}</code> },
    { key: "department", header: "Department", render: (row) => row.department ? <Badge tone="info">{row.department}</Badge> : <span className="text-text-muted">All departments</span> },
    { key: "grantedAt", header: "Granted", render: (row) => formatDate(row.grantedAt), align: "center" },
    { key: "grantedByEmail", header: "Granted By", render: (row) => row.grantedByEmail ?? "System" },
    {
      key: "actions",
      header: "",
      render: (row) => (
        <Button
          variant="danger"
          size="sm"
          onClick={() => {
            setSelectedAssignment(row);
            setDeleteDialogOpen(true);
          }}
          disabled={revokeMutation.isPending}
        >
          Revoke
        </Button>
      ),
      align: "center",
    },
  ];

  if (!user) return <Spinner label="Loading your portal…" />;
  if (assignmentsLoading || permissionsLoading || usersLoading) return <Spinner label="Loading…" />;
  if (assignmentsError) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load permissions</h1>
            <p className="mt-2 text-sm text-text-muted">{assignmentsError instanceof Error ? assignmentsError.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="Coordinator Permissions"
          description="Manage granular permissions for LEAP coordinators. Assign specific permissions with department scope."
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface shadow-sm">
            <div className="border-b border-border px-6 py-5">
              <h3 className="text-sm font-semibold text-text">Grant Permission</h3>
              <p className="mt-0.5 text-xs text-text-muted">
                Assign a specific permission to a coordinator. Department scope limits the permission to that department only.
              </p>
            </div>
            <form onSubmit={onGrant} className="space-y-4 px-6 py-5">
              <FormField label="Coordinator" htmlFor="coordinatorId" required>
                <Select
                  id="coordinatorId"
                  value={coordinatorId}
                  onChange={(e) => setCoordinatorId(e.target.value)}
                  required
                >
                  <option value="">Select coordinator</option>
                  {coordinators.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.email})
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Permission" htmlFor="permissionCode" required>
                <Select
                  id="permissionCode"
                  value={permissionCode}
                  onChange={(e) => setPermissionCode(e.target.value)}
                  required
                >
                  <option value="">Select permission</option>
              {permissions.map((p: Permission) => (
                <option key={p.code} value={p.code}>
                  {p.name} ({p.code})
                </option>
              ))}
                </Select>
              </FormField>

              <FormField label="Department (optional)" htmlFor="department" hint="Leave blank for all departments">
                <Input
                  id="department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Software Engineering"
                />
              </FormField>

              <Button type="submit" loading={grantMutation.isPending} disabled={grantMutation.isPending}>
                Grant Permission
              </Button>
            </form>
          </div>

          <div className="rounded-lg border border-border bg-surface shadow-sm">
            <div className="border-b border-border px-6 py-5">
              <h3 className="text-sm font-semibold text-text">Available Permissions</h3>
              <p className="mt-0.5 text-xs text-text-muted">
                System-defined permissions that can be assigned to coordinators.
              </p>
            </div>
            <div className="divide-y divide-border p-4 space-y-3 max-h-96 overflow-y-auto">
              {permissions.map((p: Permission) => (
                <div key={p.code} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text">{p.name}</p>
                    <p className="mt-0.5 text-xs text-text-muted">{p.code}</p>
                    {p.description && <p className="mt-0.5 text-xs text-text-muted">{p.description}</p>}
                  </div>
                  <code className="text-xs bg-muted px-2 py-1 rounded whitespace-nowrap">{p.code}</code>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-text">Assigned Permissions ({assignments.length})</h3>
          <DataTable
            columns={columns}
            data={assignments}
            keyFn={(row) => row.id}
            emptyTitle="No permissions assigned yet"
            emptyDescription="Use the form above to grant permissions to coordinators."
          />
        </div>

        <ConfirmDialog
          open={deleteDialogOpen}
          onClose={() => setDeleteDialogOpen(false)}
          onConfirm={onConfirmRevoke}
          title="Revoke Permission"
          message={`Are you sure you want to revoke this permission from ${selectedAssignment?.coordinatorEmail ?? "this coordinator"}?`}
          confirmLabel="Revoke"
          confirmVariant="danger"
          loading={revokeMutation.isPending}
        />
      </div>
    </PortalFrame>
  );
}