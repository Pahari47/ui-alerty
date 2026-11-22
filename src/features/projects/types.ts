import type { MonitorStatus } from "@/features/monitors/types";
import { isRecord, missing, requireString } from "@/lib/parse";

const MONITOR_STATUSES = new Set<MonitorStatus>(["new", "up", "down", "paused"]);

export type ProjectMonitor = {
  id: string;
  name: string;
  status: MonitorStatus;
  running: boolean;
};

export type Project = {
  id: string;
  name: string;
  badge_token: string;
  badge_url: string;
  created_at: string;
  updated_at: string;
  monitors: ProjectMonitor[];
};

function parseProjectMonitors(value: unknown): ProjectMonitor[] {
  if (!Array.isArray(value)) missing("monitors");
  return value.map((item) => {
    if (!isRecord(item)) missing("monitors");
    if (typeof item.id !== "string") missing("monitors.id");
    if (typeof item.name !== "string") missing("monitors.name");
    const status = item.status;
    if (typeof status !== "string" || !MONITOR_STATUSES.has(status as MonitorStatus)) {
      missing("monitors.status");
    }
    if (typeof item.running !== "boolean") missing("monitors.running");
    return {
      id: item.id,
      name: item.name,
      status: status as MonitorStatus,
      running: item.running,
    };
  });
}

export function parseProject(value: unknown): Project {
  if (!isRecord(value)) missing("project");
  return {
    id: requireString(value, "id"),
    name: requireString(value, "name"),
    badge_token: requireString(value, "badge_token"),
    badge_url: requireString(value, "badge_url"),
    created_at: requireString(value, "created_at"),
    updated_at: requireString(value, "updated_at"),
    monitors: parseProjectMonitors(value.monitors),
  };
}

export function parseProjects(value: unknown): Project[] {
  if (!Array.isArray(value)) missing("projects");
  return value.map((item) => parseProject(item));
}
