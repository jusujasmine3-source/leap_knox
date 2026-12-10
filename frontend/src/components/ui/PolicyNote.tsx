import { ShieldAlert } from "lucide-react";
import { hasUnconfirmedPolicy } from "@/lib/config/policies";

/**
 * Visible marker shown wherever configurable (unconfirmed) university policy
 * is used, so a reviewer is never misled into treating placeholders as
 * official rules. Renders nothing once all policies are confirmed.
 */
export function PolicyNote({ label }: { label?: string }) {
  if (!hasUnconfirmedPolicy()) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-bg px-2.5 py-1 text-xs font-medium text-warning">
      <ShieldAlert size={14} />
      {label ?? "Policy pending confirmation"}
    </span>
  );
}