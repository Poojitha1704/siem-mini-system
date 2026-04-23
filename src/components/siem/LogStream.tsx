import type { LogEntry } from "@/lib/siem/types";
import { format } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export function LogStream({ logs }: { logs: LogEntry[] }) {
  const recent = [...logs].slice(-200).reverse();
  return (
    <ScrollArea className="h-[460px]">
      <div className="font-mono text-[11px] leading-relaxed">
        {recent.map((l) => (
          <div
            key={l.id}
            className="flex gap-2 border-b border-border/40 px-2 py-1 hover:bg-muted/30"
          >
            <span className="shrink-0 text-muted-foreground">{format(l.timestamp, "HH:mm:ss")}</span>
            <span className="shrink-0 w-20 truncate text-[color:var(--primary)]">{l.source}</span>
            <span className={cn(
              "shrink-0 w-16",
              l.status === "failure" ? "text-[color:var(--severity-high)]" : "text-[color:var(--success)]",
            )}>
              {l.status}
            </span>
            <span className="shrink-0 w-32 truncate text-foreground/80">{l.eventType}</span>
            <span className="shrink-0 w-32 truncate text-muted-foreground">{l.sourceIp}</span>
            <span className="truncate text-foreground/70">{l.message}</span>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
