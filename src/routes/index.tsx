import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useSiemEngine } from "@/hooks/useSiemEngine";
import { SEVERITY_RANK } from "@/lib/siem/detector";
import type { Alert, EventType, LogEntry, Severity } from "@/lib/siem/types";
import { StatCard } from "@/components/siem/StatCard";
import { LogsOverTimeChart, TopIpsChart, EventDistributionChart } from "@/components/siem/Charts";
import { AlertsFeed } from "@/components/siem/AlertsFeed";
import { LogStream } from "@/components/siem/LogStream";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Activity, AlertTriangle, ShieldAlert, Radar, Pause, Play, Zap, Download } from "lucide-react";

export const Route = createFileRoute("/")({
  component: SiemDashboard,
  head: () => ({
    meta: [
      { title: "SentinelOps — Mini SIEM Dashboard" },
      { name: "description", content: "Real-time security log monitoring, threat detection, and alerting dashboard." },
    ],
  }),
});

const TIME_RANGES = [
  { label: "Last 5m", value: 5 * 60_000 },
  { label: "Last 15m", value: 15 * 60_000 },
  { label: "Last 1h", value: 60 * 60_000 },
  { label: "All", value: 0 },
];

const EVENT_OPTS: (EventType | "all")[] = [
  "all", "login_success", "login_failed", "file_access",
  "network_traffic", "privilege_escalation", "port_scan", "config_change",
];

function SiemDashboard() {
  const { logs, alerts, running, setRunning, rate, setRate, injectAttack } = useSiemEngine();

  const [range, setRange] = useState<number>(15 * 60_000);
  const [severity, setSeverity] = useState<Severity | "all">("all");
  const [eventType, setEventType] = useState<EventType | "all">("all");

  const cutoff = range === 0 ? 0 : Date.now() - range;

  const filteredLogs = useMemo<LogEntry[]>(() => {
    return logs.filter((l) => {
      if (l.timestamp < cutoff) return false;
      if (eventType !== "all" && l.eventType !== eventType) return false;
      return true;
    });
  }, [logs, cutoff, eventType]);

  const filteredAlerts = useMemo<Alert[]>(() => {
    return alerts.filter((a) => {
      if (a.timestamp < cutoff) return false;
      if (severity !== "all" && a.severity !== severity) return false;
      if (eventType !== "all" && a.eventType !== eventType) return false;
      return true;
    });
  }, [alerts, cutoff, severity, eventType]);

  const highCount = filteredAlerts.filter((a) => a.severity === "high").length;
  const mediumCount = filteredAlerts.filter((a) => a.severity === "medium").length;
  const failureRate = filteredLogs.length
    ? Math.round((filteredLogs.filter((l) => l.status === "failure").length / filteredLogs.length) * 100)
    : 0;

  const exportCsv = () => {
    const header = "id,timestamp,severity,rule,event_type,source_ip,affected_system,description\n";
    const rows = filteredAlerts.map((a) =>
      [a.id, new Date(a.timestamp).toISOString(), a.severity, a.rule, a.eventType, a.sourceIp, a.affectedSystem, `"${a.description.replace(/"/g, '""')}"`].join(",")
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `siem-alerts-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[color:var(--primary)]/40 bg-[color:var(--primary)]/10 glow-primary">
              <ShieldAlert className="h-4 w-4 text-[color:var(--primary)]" />
            </div>
            <div>
              <h1 className="font-mono text-sm font-semibold tracking-wider">
                SENTINEL<span className="text-gradient-primary">OPS</span>
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                Mini SIEM · Live SOC view
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/60 px-3 py-1 font-mono">
              <span className={`h-1.5 w-1.5 rounded-full ${running ? "bg-[color:var(--success)] pulse-dot" : "bg-muted-foreground"}`} />
              {running ? "INGESTING" : "PAUSED"}
            </span>
            <Button size="sm" variant="outline" onClick={() => setRunning(!running)}>
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="ml-1.5">{running ? "Pause" : "Resume"}</span>
            </Button>
            <Button size="sm" variant="outline" onClick={injectAttack}>
              <Zap className="h-3.5 w-3.5" />
              <span className="ml-1.5">Simulate Attack</span>
            </Button>
            <Button size="sm" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" />
              <span className="ml-1.5">Export CSV</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-4 px-6 py-6">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-card/40 p-3 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">Range</Label>
            <Select value={String(range)} onValueChange={(v) => setRange(Number(v))}>
              <SelectTrigger className="h-8 w-[120px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TIME_RANGES.map((r) => (
                  <SelectItem key={r.value} value={String(r.value)}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">Severity</Label>
            <Select value={severity} onValueChange={(v) => setSeverity(v as Severity | "all")}>
              <SelectTrigger className="h-8 w-[120px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">Event</Label>
            <Select value={eventType} onValueChange={(v) => setEventType(v as EventType | "all")}>
              <SelectTrigger className="h-8 w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {EVENT_OPTS.map((e) => (
                  <SelectItem key={e} value={e}>{e}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Label htmlFor="rate" className="text-[10px] uppercase tracking-widest text-muted-foreground">Slow stream</Label>
            <Switch id="rate" checked={rate > 1500} onCheckedChange={(c) => setRate(c ? 3500 : 1500)} />
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard
            label="Logs Collected"
            value={filteredLogs.length.toLocaleString()}
            hint={`${logs.length.toLocaleString()} total · ${failureRate}% failures`}
            tone="primary"
            icon={<Activity className="h-4 w-4" />}
          />
          <StatCard
            label="Active Alerts"
            value={filteredAlerts.length}
            hint="rule-based detections"
            tone={filteredAlerts.length > 0 ? "warn" : "default"}
            icon={<AlertTriangle className="h-4 w-4" />}
          />
          <StatCard
            label="High Severity"
            value={highCount}
            hint={highCount > 0 ? "Immediate attention" : "Clear"}
            tone={highCount > 0 ? "danger" : "success"}
            icon={<ShieldAlert className="h-4 w-4" />}
          />
          <StatCard
            label="Detection Rules"
            value="6"
            hint={`brute force · blacklist · spike · scan · escalation · geo`}
            tone="default"
            icon={<Radar className="h-4 w-4" />}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel title="Logs over time" subtitle="Total ingested · failures highlighted" className="lg:col-span-2">
            <LogsOverTimeChart logs={filteredLogs} />
          </Panel>
          <Panel title="Event distribution" subtitle="By event type">
            <EventDistributionChart logs={filteredLogs} />
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel title="Top source IPs" subtitle="Most active addresses">
            <TopIpsChart logs={filteredLogs} />
          </Panel>
          <Panel
            title="Alert feed"
            subtitle={`${filteredAlerts.length} active · sorted by recency`}
            className="lg:col-span-2"
          >
            <AlertsFeed alerts={filteredAlerts} />
          </Panel>
        </div>

        {/* Live log stream */}
        <Panel title="Raw log stream" subtitle="Normalized, structured · last 200 events">
          <LogStream logs={filteredLogs} />
        </Panel>

        <footer className="pt-2 text-center text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          Local simulation · No external data · Detection rules R1–R6 active
          {` · alerts: H ${highCount} · M ${mediumCount}`}
        </footer>
      </main>
    </div>
  );
}

function Panel({
  title, subtitle, children, className,
}: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-border/60 bg-card/50 backdrop-blur-sm ${className ?? ""}`}>
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-2.5">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-foreground">{title}</h2>
          {subtitle && <p className="text-[10px] text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      <div className="p-3">{children}</div>
    </section>
  );
}
