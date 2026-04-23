import type { Alert } from "@/lib/siem/types";
import { SeverityBadge } from "./SeverityBadge";
import { format } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";

export function AlertsFeed({ alerts }: { alerts: Alert[] }) {
  if (!alerts.length) {
    return (
      <div className="flex h-full items-center justify-center py-12 text-sm text-muted-foreground">
        No alerts triggered. System nominal.
      </div>
    );
  }
  return (
    <ScrollArea className="h-[460px] pr-3">
      <ul className="space-y-2">
        {alerts.slice(0, 80).map((a) => (
          <li
            key={a.id}
            className="rounded-lg border border-border/70 bg-background/40 p-3 transition-colors hover:border-[color:var(--primary)]/40"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={a.severity} />
                  <span className="truncate text-sm font-medium text-foreground">{a.rule}</span>
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">{a.description}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-muted-foreground">
                  <span>src: <span className="text-foreground/80">{a.sourceIp}</span></span>
                  <span>tgt: <span className="text-foreground/80">{a.affectedSystem}</span></span>
                  <span>{format(a.timestamp, "HH:mm:ss")}</span>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}
