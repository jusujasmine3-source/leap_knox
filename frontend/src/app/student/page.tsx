"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Spinner } from "@/components/ui/Feedback";
import { relativeTime } from "@/lib/utils/format";

export default function StudentDashboard() {
  const { user, initializing } = useAuth();

  const { data, isLoading, error } = useQuery({
    queryKey: ["studentDashboard", user?.id],
    queryFn: () => api.analytics.dashboard("student", user!.id),
    enabled: !!user && !initializing,
  });

  if (initializing || !user) return <Spinner label="Loading your portal…" />;
  if (isLoading) return <Spinner label="Loading dashboard…" />;
  if (error) {
    return (
      <PortalFrame role="student">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-text">Unable to load dashboard</h1>
            <p className="mt-2 text-sm text-text-muted">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
          </div>
        </div>
      </PortalFrame>
    );
  }
  if (!data) return <Spinner label="Loading dashboard…" />;

  return (
    <PortalFrame role="student">
      <div className="space-y-6">
        <PageHeader
          title="Student Dashboard"
          description="Welcome back to your Digital LEAP internship portal."
        />

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {data.stats.map((s) => (
            <StatCard
              key={s.label}
              label={s.label}
              value={s.value}
              hint={s.hint}
              tone={s.tone}
            />
          ))}
        </div>

        <div className="rounded-lg border border-border bg-surface shadow-sm">
          <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
            <div>
              <h3 className="text-sm font-semibold text-text">Recent Activity</h3>
              <p className="mt-0.5 text-xs text-text-muted">Latest updates from your internship journey</p>
            </div>
          </div>
          <div className="divide-y divide-border">
            {data.activities.length > 0 ? (
              data.activities.map((a) => (
                <div key={a.id} className="px-6 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text">{a.title}</p>
                      <p className="mt-0.5 text-sm text-text-muted">{a.description}</p>
                    </div>
                    <p className="text-[11px] font-medium text-text-subtle whitespace-nowrap">
                      {relativeTime(a.timestamp)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="px-6 py-12 text-center text-sm text-text-muted">
                No recent activity yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </PortalFrame>
  );
}