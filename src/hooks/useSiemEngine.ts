import { useEffect, useMemo, useRef, useState } from "react";
import { generateLog, seedHistorical } from "@/lib/siem/generator";
import { detect } from "@/lib/siem/detector";
import type { LogEntry } from "@/lib/siem/types";

const MAX_LOGS = 2000;

export function useSiemEngine() {
  const [logs, setLogs] = useState<LogEntry[]>(() => seedHistorical(300));
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1500); // ms between batches
  const seenAlertIds = useRef<Set<string>>(new Set());
  const [newAlertCount, setNewAlertCount] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const batchSize = 1 + Math.floor(Math.random() * 3);
      const now = Date.now();
      setLogs((prev) => {
        const next = [...prev];
        for (let i = 0; i < batchSize; i++) next.push(generateLog(now + i));
        return next.length > MAX_LOGS ? next.slice(next.length - MAX_LOGS) : next;
      });
    }, rate);
    return () => clearInterval(id);
  }, [running, rate]);

  const alerts = useMemo(() => detect(logs), [logs]);

  // track newly-detected alerts (best-effort)
  useEffect(() => {
    let added = 0;
    for (const a of alerts) {
      if (!seenAlertIds.current.has(a.rule + a.sourceIp + a.timestamp)) {
        seenAlertIds.current.add(a.rule + a.sourceIp + a.timestamp);
        added++;
      }
    }
    if (added > 0) setNewAlertCount((c) => c + added);
  }, [alerts]);

  const injectAttack = () => {
    const now = Date.now();
    const burst: LogEntry[] = [];
    for (let i = 0; i < 7; i++) burst.push(generateLog(now + i, { forceAttack: true }));
    setLogs((prev) => [...prev, ...burst].slice(-MAX_LOGS));
  };

  const clearNewCount = () => setNewAlertCount(0);

  return { logs, alerts, running, setRunning, rate, setRate, injectAttack, newAlertCount, clearNewCount };
}
