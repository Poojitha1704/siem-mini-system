export type Severity = "low" | "medium" | "high";
export type EventType =
  | "login_success"
  | "login_failed"
  | "file_access"
  | "network_traffic"
  | "privilege_escalation"
  | "port_scan"
  | "config_change";

export interface LogEntry {
  id: string;
  timestamp: number;
  source: "system" | "application" | "network";
  sourceIp: string;
  destIp: string;
  user: string;
  eventType: EventType;
  status: "success" | "failure";
  message: string;
  bytes?: number;
}

export interface Alert {
  id: string;
  timestamp: number;
  rule: string;
  severity: Severity;
  eventType: EventType;
  affectedSystem: string;
  sourceIp: string;
  description: string;
  logIds: string[];
}
