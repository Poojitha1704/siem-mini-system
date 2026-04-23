import type { Severity } from "@/lib/siem/types";
import { cn } from "@/lib/utils";

const styles: Record<Severity, string> = {
  low: "bg-[color:var(--severity-low)]/15 text-[color:var(--severity-low)] border-[color:var(--severity-low)]/40",
  medium: "bg-[color:var(--severity-medium)]/15 text-[color:var(--severity-medium)] border-[color:var(--severity-medium)]/40",
  high: "bg-[color:var(--severity-high)]/15 text-[color:var(--severity-high)] border-[color:var(--severity-high)]/50",
};

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        styles[severity],
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full bg-current", severity === "high" && "pulse-dot")} />
      {severity}
    </span>
  );
}
