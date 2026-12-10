import { humanize } from "@/lib/utils/format";

export type BadgeTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "primary";

const TONE_CLASS: Record<BadgeTone, string> = {
  success: "bg-success-bg text-success-text border border-success/20",
  warning: "bg-warning-bg text-warning-text border border-warning/20",
  danger: "bg-danger-bg text-danger-text border border-danger/20",
  info: "bg-info-bg text-info-text border border-info/20",
  neutral: "bg-background text-text-muted border border-border",
  primary: "bg-primary-50 text-primary-600 border border-primary-100",
};

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASS[tone]}`}
    >
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, BadgeTone> = {
  // opportunities
  draft: "neutral",
  published: "primary",
  closed: "neutral",
  // applications
  submitted: "info",
  under_review: "warning",
  approved: "success",
  rejected: "danger",
  withdrawn: "neutral",
  // placements
  // reports
  reviewed: "success",
  // assessments
  pending: "warning",
  completed: "success",
  // generic
  active: "success",
  inactive: "neutral",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge tone={STATUS_TONE[status] ?? "neutral"}>{humanize(status)}</Badge>
  );
}