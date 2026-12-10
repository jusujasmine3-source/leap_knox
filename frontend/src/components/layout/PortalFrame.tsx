import { RouteGuard } from "@/components/auth/RouteGuard";
import { PortalShell } from "./PortalShell";
import type { Role } from "@/lib/types/models";

export function PortalFrame({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  return (
    <RouteGuard role={role}>
      <PortalShell>{children}</PortalShell>
    </RouteGuard>
  );
}