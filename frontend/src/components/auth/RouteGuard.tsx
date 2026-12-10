"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, portalPath } from "@/lib/auth/AuthContext";
import type { Role } from "@/lib/types/models";
import { Spinner } from "@/components/ui/Feedback";

/**
 * Guards a portal route. Redirects unauthenticated users to /login and
 * users with the wrong role to their own portal. Server-side permission
 * enforcement is the backend's responsibility (Phase 2); this is UX only.
 */
export function RouteGuard({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const { user, initializing } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (initializing) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== role) {
      router.replace(portalPath(user.role));
    }
  }, [user, initializing, role, router]);

  if (initializing || !user || user.role !== role) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Verifying your session…" />
      </div>
    );
  }

  return <>{children}</>;
}