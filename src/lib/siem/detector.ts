import type { Alert, LogEntry, Severity } from "./types";
import { BLACKLISTED_IPS } from "./generator";

const rid = () => Math.random().toString(36).slice(2, 11);

/**
 * Run rule-based detection over the FULL log set and return all alerts.
 * Pure function — recompute on every change. Cheap for thousands of logs.
 *
 * Rules:
 *  R1 brute_force         : >=5 login_failed from same IP within 60s -> high
 *  R2 blacklisted_ip      : any event from blacklisted IP            -> high
 *  R3 traffic_spike       : sum(bytes) within 30s > 3MB              -> medium
 *  R4 unauthorized_access : privilege_escalation failure             -> high
 *  R5 port_scan           : port_scan event                          -> medium
 *  R6 unusual_login       : login_success from external IP           -> low
 */
export function detect(logs: LogEntry[]): Alert[] {
  const alerts: Alert[] = [];
  const sorted = [...logs].sort((a, b) => a.timestamp - b.timestamp);

  // R1 — brute force, sliding window per IP
  const failsByIp = new Map<string, LogEntry[]>();
  for (const log of sorted) {
    if (log.eventType !== "login_failed") continue;
    const arr = failsByIp.get(log.sourceIp) ?? [];
    arr.push(log);
    failsByIp.set(log.sourceIp, arr);
  }
  for (const [ip, arr] of failsByIp) {
    let i = 0;
    for (let j = 0; j < arr.length; j++) {
      while (arr[j].timestamp - arr[i].timestamp > 60_000) i++;
      if (j - i + 1 >= 5) {
        const window = arr.slice(i, j + 1);
        alerts.push(makeAlert({
          rule: "Brute Force Attempt",
          severity: "high",
          eventType: "login_failed",
          sourceIp: ip,
          affectedSystem: window[window.length - 1].destIp,
          description: `${window.length} failed logins from ${ip} in 60s`,
          logIds: window.map((l) => l.id),
          timestamp: window[window.length - 1].timestamp,
        }));
        i = j + 1; // avoid duplicate alerts in same burst
      }
    }
  }

  // R2 — blacklisted IPs
  for (const log of sorted) {
    if (BLACKLISTED_IPS.has(log.sourceIp)) {
      alerts.push(makeAlert({
        rule: "Blacklisted IP",
        severity: "high",
        eventType: log.eventType,
        sourceIp: log.sourceIp,
        affectedSystem: log.destIp,
        description: `Activity from known malicious IP ${log.sourceIp}`,
        logIds: [log.id],
        timestamp: log.timestamp,
      }));
    }
  }

  // R3 — traffic spike, 30s rolling sum
  const traffic = sorted.filter((l) => l.eventType === "network_traffic" && l.bytes);
  let i = 0, sum = 0;
  const buf: LogEntry[] = [];
  for (let j = 0; j < traffic.length; j++) {
    sum += traffic[j].bytes!;
    buf.push(traffic[j]);
    while (traffic[j].timestamp - traffic[i].timestamp > 30_000) {
      sum -= traffic[i].bytes!;
      buf.shift();
      i++;
    }
    if (sum > 3_000_000) {
      alerts.push(makeAlert({
        rule: "Network Traffic Spike",
        severity: "medium",
        eventType: "network_traffic",
        sourceIp: traffic[j].sourceIp,
        affectedSystem: traffic[j].destIp,
        description: `${(sum / 1_000_000).toFixed(2)}MB in 30s window`,
        logIds: buf.map((l) => l.id),
        timestamp: traffic[j].timestamp,
      }));
      sum = 0;
      buf.length = 0;
      i = j + 1;
    }
  }

  // R4 — unauthorized privilege escalation
  for (const log of sorted) {
    if (log.eventType === "privilege_escalation" && log.status === "failure") {
      alerts.push(makeAlert({
        rule: "Unauthorized Access",
        severity: "high",
        eventType: "privilege_escalation",
        sourceIp: log.sourceIp,
        affectedSystem: log.destIp,
        description: `Privilege escalation attempt by ${log.user}`,
        logIds: [log.id],
        timestamp: log.timestamp,
      }));
    }
  }

  // R5 — port scan
  for (const log of sorted) {
    if (log.eventType === "port_scan") {
      alerts.push(makeAlert({
        rule: "Port Scan Detected",
        severity: "medium",
        eventType: "port_scan",
        sourceIp: log.sourceIp,
        affectedSystem: log.destIp,
        description: `Port scan from ${log.sourceIp}`,
        logIds: [log.id],
        timestamp: log.timestamp,
      }));
    }
  }

  // R6 — unusual login (success from external)
  for (const log of sorted) {
    if (
      log.eventType === "login_success" &&
      !log.sourceIp.startsWith("10.") &&
      !log.sourceIp.startsWith("192.168.")
    ) {
      alerts.push(makeAlert({
        rule: "Unusual Login Location",
        severity: "low",
        eventType: "login_success",
        sourceIp: log.sourceIp,
        affectedSystem: log.destIp,
        description: `Login by ${log.user} from external IP ${log.sourceIp}`,
        logIds: [log.id],
        timestamp: log.timestamp,
      }));
    }
  }

  return alerts.sort((a, b) => b.timestamp - a.timestamp);
}

function makeAlert(a: Omit<Alert, "id">): Alert {
  return { id: rid(), ...a };
}

export const SEVERITY_RANK: Record<Severity, number> = { low: 1, medium: 2, high: 3 };
