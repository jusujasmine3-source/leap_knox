"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, portalPath } from "@/lib/auth/AuthContext";
import { Spinner } from "@/components/ui/Feedback";

export default function Home() {
  const { user, initializing } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (initializing) return;
    if (user) router.replace(portalPath(user.role));
    else router.replace("/login");
  }, [user, initializing, router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner label="Opening Digital LEAP…" />
    </div>
  );
}