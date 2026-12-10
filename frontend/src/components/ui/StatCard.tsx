import type { StatCardData } from "@/lib/types/models";

const TONE: Record<
  NonNullable<StatCardData["tone"]>,
  { accent: string; value: string; bg: string }
> = {
  default: { accent: "bg-slate-400", value: "text-text", bg: "bg-background/50" },
  success: { accent: "bg-success", value: "text-success", bg: "bg-success-bg" },
  warning: { accent: "bg-warning", value: "text-warning", bg: "bg-warning-bg" },
  danger: { accent: "bg-danger", value: "text-danger", bg: "bg-danger-bg" },
  info: { accent: "bg-info", value: "text-info", bg: "bg-info-bg" },
};

export function StatCard({ label, value, hint, tone = "default" }: StatCardData) {
  const t = TONE[tone];
  return (
    <div className="rounded-lg border border-border bg-surface p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
            {label}
          </p>
          <p className={`mt-2 text-3xl font-semibold ${t.value}`}>{value}</p>
          {hint && <p className="mt-1 text-xs text-text-subtle">{hint}</p>}
        </div>
        <div className={`h-8 w-8 rounded-md flex items-center justify-center ${t.accent} ${t.bg}`} />
      </div>
    </div>
  );
}