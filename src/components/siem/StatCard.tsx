import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "primary" | "danger" | "warn" | "success";
}) {
  const toneRing: Record<string, string> = {
    default: "border-border",
    primary: "border-[color:var(--primary)]/40",
    danger: "border-[color:var(--severity-high)]/50",
    warn: "border-[color:var(--severity-medium)]/40",
    success: "border-[color:var(--success)]/40",
  };
  const toneText: Record<string, string> = {
    default: "text-foreground",
    primary: "text-[color:var(--primary)]",
    danger: "text-[color:var(--severity-high)]",
    warn: "text-[color:var(--severity-medium)]",
    success: "text-[color:var(--success)]",
  };
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border bg-card/60 p-4 backdrop-blur-sm transition-colors scanline",
        toneRing[tone],
      )}
    >
      <div className="flex items-start justify-between">
        <div className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
          {label}
        </div>
        {icon && <div className={cn("opacity-70", toneText[tone])}>{icon}</div>}
      </div>
      <div className={cn("mt-2 font-mono text-3xl font-semibold tabular-nums", toneText[tone])}>
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}
