"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import type { AnyUser } from "@/lib/types/models";
import { ROLE_LABELS } from "@/lib/types/models";
import { formatDate } from "@/lib/utils/format";
import { humanize } from "@/lib/utils/format";
import { useToast } from "@/components/providers/ToastProvider";

export default function AdminUsers() {
  const { user } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [toggleDialog, setToggleDialog] = useState(false);
  const [toggleId, setToggleId] = useState<string | null>(null);
  const [toggleActive, setToggleActive] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ["adminUsers"],
    queryFn: () => api.admin.listUsers(),
    enabled: !!user,
  });

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const q = search.toLowerCase();
      return (
        u.firstName.toLowerCase().includes(q) ||
        u.lastName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, search]);

  const onToggle = async () => {
    if (!toggleId) return;
    setIsToggling(true);
    try {
      await api.admin.setUserActive(toggleId, toggleActive);
      toast.success(`User ${toggleActive ? "activated" : "deactivated"} successfully.`);
      setToggleDialog(false);
      setToggleId(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to update user status.");
    } finally {
      setIsToggling(false);
    }
  };

  if (!user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading users…" />;
  if (error) {
    return (
      <PortalFrame role="admin">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load users</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }

  const columns: Column<AnyUser>[] = [
    { key: "firstName", header: "First Name", render: (row) => row.firstName },
    { key: "lastName", header: "Last Name", render: (row) => row.lastName },
    { key: "email", header: "Email", render: (row) => row.email },
    { key: "role", header: "Role", render: (row) => ROLE_LABELS[row.role] || humanize(row.role) },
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
    {
      key: "actions",
      header: "",
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setToggleId(row.id);
            setToggleActive(!row.active);
            setToggleDialog(true);
          }}
        >
          {row.active ? "Deactivate" : "Activate"}
        </Button>
      ),
      align: "center",
    },
  ];

  return (
    <PortalFrame role="admin">
      <div className="space-y-6">
        <PageHeader
          title="User Management"
          description="Manage university user accounts, roles, and access status."
          actions={
            <SearchInput value={search} onChange={(v) => setSearch(v)} />
          }
        />

        <DataTable
          columns={columns}
          data={filtered}
          keyFn={(row) => row.id}
          emptyTitle="No users found"
          emptyDescription="No users match your search criteria."
        />

        <ConfirmDialog
          open={toggleDialog}
          onClose={() => setToggleDialog(false)}
          onConfirm={onToggle}
          title={toggleActive ? "Activate User" : "Deactivate User"}
          message={`Are you sure you want to ${toggleActive ? "activate" : "deactivate"} this user account?`}
          confirmLabel={toggleActive ? "Activate" : "Deactivate"}
          loading={isToggling}
        />
      </div>
    </PortalFrame>
  );
}
