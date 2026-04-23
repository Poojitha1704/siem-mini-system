import { useMemo } from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from "recharts";
import type { LogEntry } from "@/lib/siem/types";
import { format } from "date-fns";

const AXIS = "oklch(0.7 0.03 240)";
const GRID = "oklch(0.32 0.04 252 / 0.5)";

const PIE_COLORS = [
  "var(--chart-1)", "var(--chart-2)", "var(--chart-3)",
  "var(--chart-4)", "var(--chart-5)", "var(--severity-medium)", "var(--severity-low)",
];

function tooltipStyle() {
  return {
    contentStyle: {
      background: "oklch(0.22 0.035 252)",
      border: "1px solid oklch(0.32 0.04 252)",
      borderRadius: 8,
      fontSize: 12,
      color: "oklch(0.96 0.01 230)",
    },
    labelStyle: { color: "oklch(0.7 0.03 240)" },
  };
}

export function LogsOverTimeChart({ logs }: { logs: LogEntry[] }) {
  const data = useMemo(() => {
    if (!logs.length) return [];
    const bucketMs = 10_000;
    const map = new Map<number, { t: number; total: number; failures: number }>();
    for (const l of logs) {
      const b = Math.floor(l.timestamp / bucketMs) * bucketMs;
      const cur = map.get(b) ?? { t: b, total: 0, failures: 0 };
      cur.total++;
      if (l.status === "failure") cur.failures++;
      map.set(b, cur);
    }
    return [...map.values()].sort((a, b) => a.t - b.t).slice(-40);
  }, [logs]);

  const ts = tooltipStyle();
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
        <XAxis
          dataKey="t" stroke={AXIS} tick={{ fontSize: 10 }}
          tickFormatter={(v) => format(v, "HH:mm:ss")}
        />
        <YAxis stroke={AXIS} tick={{ fontSize: 10 }} />
        <Tooltip {...ts} labelFormatter={(v) => format(v as number, "HH:mm:ss")} />
        <Line
          type="monotone" dataKey="total" name="Logs"
          stroke="var(--primary)" strokeWidth={2} dot={false}
        />
        <Line
          type="monotone" dataKey="failures" name="Failures"
          stroke="var(--severity-high)" strokeWidth={2} dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function TopIpsChart({ logs }: { logs: LogEntry[] }) {
  const data = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of logs) map.set(l.sourceIp, (map.get(l.sourceIp) ?? 0) + 1);
    return [...map.entries()]
      .map(([ip, count]) => ({ ip, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [logs]);

  const ts = tooltipStyle();
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" stroke={AXIS} tick={{ fontSize: 10 }} />
        <YAxis dataKey="ip" type="category" stroke={AXIS} tick={{ fontSize: 10 }} width={100} />
        <Tooltip {...ts} />
        <Bar dataKey="count" fill="var(--primary)" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function EventDistributionChart({ logs }: { logs: LogEntry[] }) {
  const data = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of logs) map.set(l.eventType, (map.get(l.eventType) ?? 0) + 1);
    return [...map.entries()].map(([name, value]) => ({ name, value }));
  }, [logs]);

  const ts = tooltipStyle();
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data} dataKey="value" nameKey="name"
          cx="50%" cy="50%" innerRadius={45} outerRadius={80}
          paddingAngle={2} stroke="oklch(0.22 0.035 252)"
        >
          {data.map((_, i) => (
            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip {...ts} />
        <Legend
          wrapperStyle={{ fontSize: 10, color: AXIS }}
          iconSize={8}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
