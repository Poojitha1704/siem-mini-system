import type { LogEntry, EventType } from "./types";

const USERS = ["root", "admin", "alice", "bob", "carol", "svc_deploy", "guest"];
const INTERNAL_IPS = ["10.0.0.5", "10.0.0.12", "192.168.1.10", "192.168.1.42"];
const EXTERNAL_IPS = [
  "203.0.113.42", "198.51.100.7", "185.220.101.5",
  "45.129.14.88", "172.105.33.21", "8.8.8.8",
];
export const BLACKLISTED_IPS = new Set(["185.220.101.5", "45.129.14.88"]);

const SOURCES: LogEntry["source"][] = ["system", "application", "network"];
const EVENT_TYPES: EventType[] = [
  "login_success", "login_failed", "file_access",
  "network_traffic", "privilege_escalation", "port_scan", "config_change",
];

const pick = <T>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
const rid = () => Math.random().toString(36).slice(2, 11);

export function generateLog(now = Date.now(), opts?: { forceAttack?: boolean }): LogEntry {
  const attack = opts?.forceAttack ?? Math.random() < 0.18;
  const source = pick(SOURCES);
  let eventType: EventType = pick(EVENT_TYPES);
  let status: "success" | "failure" = Math.random() < 0.75 ? "success" : "failure";
  let sourceIp = pick([...INTERNAL_IPS, ...EXTERNAL_IPS]);
  const destIp = pick(INTERNAL_IPS);
  const user = pick(USERS);

  if (attack) {
    const mode = Math.random();
    if (mode < 0.5) {
      eventType = "login_failed";
      status = "failure";
      sourceIp = pick(EXTERNAL_IPS);
    } else if (mode < 0.75) {
      eventType = "port_scan";
      sourceIp = pick([...EXTERNAL_IPS, ...Array.from(BLACKLISTED_IPS)]);
    } else {
      eventType = "privilege_escalation";
      status = "failure";
    }
  }

  const bytes = eventType === "network_traffic"
    ? Math.floor(Math.random() * (attack ? 5_000_000 : 200_000))
    : undefined;

  const messages: Record<EventType, string> = {
    login_success: `User ${user} authenticated from ${sourceIp}`,
    login_failed: `Failed password for ${user} from ${sourceIp}`,
    file_access: `${user} accessed /var/data/file_${Math.floor(Math.random() * 99)}`,
    network_traffic: `Outbound ${bytes ?? 0}B ${sourceIp} -> ${destIp}`,
    privilege_escalation: `sudo attempt by ${user} on ${destIp}`,
    port_scan: `SYN scan detected from ${sourceIp} to ${destIp}`,
    config_change: `Config modified by ${user} on ${destIp}`,
  };

  return {
    id: rid(),
    timestamp: now,
    source,
    sourceIp,
    destIp,
    user,
    eventType,
    status,
    message: messages[eventType],
    bytes,
  };
}

export function seedHistorical(count = 250): LogEntry[] {
  const now = Date.now();
  const logs: LogEntry[] = [];
  for (let i = 0; i < count; i++) {
    logs.push(generateLog(now - (count - i) * 1500 - Math.random() * 1000));
  }
  return logs;
}
