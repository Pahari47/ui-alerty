import { ApiError, api } from "@/lib/api";
import { listChannels } from "@/features/channels/api";
import type { Channel } from "@/features/channels/types";
import { listProjects } from "@/features/projects/api";
import type { Project } from "@/features/projects/types";
import {
  parseIncidents,
  parseMonitor,
  parseMonitors,
  parsePings,
  type CreateMonitorBody,
  type Monitor,
  type MonitorIncidents,
  type Ping,
  type UpdateMonitorBody,
} from "@/features/monitors/types";

function monitorPath(id: string, suffix = ""): string {
  return `/v1/monitors/${encodeURIComponent(id)}${suffix}`;
}

export async function listMonitors(signal?: AbortSignal): Promise<Monitor[]> {
  return parseMonitors(await api("/v1/monitors", { signal }));
}

export async function getMonitor(id: string, signal?: AbortSignal): Promise<Monitor> {
  return parseMonitor(await api(monitorPath(id), { signal }));
}

export async function createMonitor(body: CreateMonitorBody): Promise<Monitor> {
  return parseMonitor(await api("/v1/monitors", { method: "POST", json: body }));
}

export async function deleteMonitor(id: string): Promise<void> {
  await api(monitorPath(id), { method: "DELETE" });
}

export async function pauseMonitor(id: string): Promise<Monitor> {
  return parseMonitor(await api(monitorPath(id, "/pause"), { method: "POST" }));
}

export async function testMonitor(id: string): Promise<Monitor> {
  return parseMonitor(await api(monitorPath(id, "/test"), { method: "POST" }));
}

export async function resumeMonitor(id: string): Promise<Monitor> {
  return parseMonitor(await api(monitorPath(id, "/resume"), { method: "POST" }));
}

export async function cloneMonitor(id: string, slug: string | null): Promise<Monitor> {
  return parseMonitor(
    await api(monitorPath(id, "/clone"), { method: "POST", json: { slug } }),
  );
}

export async function updateMonitor(id: string, body: UpdateMonitorBody): Promise<Monitor> {
  const json: UpdateMonitorBody = {};
  if (body.name !== undefined) json.name = body.name;
  if (body.only_post !== undefined) json.only_post = body.only_post;
  if (body.project_id !== undefined) json.project_id = body.project_id;
  if (body.description !== undefined) json.description = body.description;
  if (body.keyword_filtering !== undefined) json.keyword_filtering = body.keyword_filtering;
  if (body.failure_keywords !== undefined) json.failure_keywords = body.failure_keywords;
  if (body.success_keywords !== undefined) json.success_keywords = body.success_keywords;
  if (body.start_keywords !== undefined) json.start_keywords = body.start_keywords;
  if (body.keyword_no_match !== undefined) json.keyword_no_match = body.keyword_no_match;
  return parseMonitor(await api(monitorPath(id), { method: "PATCH", json }));
}

export async function updateMonitorChannels(id: string, channelIds: string[]): Promise<Monitor> {
  return parseMonitor(
    await api(monitorPath(id, "/channels"), {
      method: "PUT",
      json: { channel_ids: channelIds },
    }),
  );
}

export async function updateMonitorGroups(id: string, groupIds: string[]): Promise<Monitor> {
  return parseMonitor(
    await api(monitorPath(id, "/groups"), {
      method: "PUT",
      json: { group_ids: groupIds },
    }),
  );
}

export async function listPings(id: string, signal?: AbortSignal): Promise<Ping[]> {
  return parsePings(await api(monitorPath(id, "/pings"), { signal }));
}

export async function listIncidents(id: string, signal?: AbortSignal): Promise<MonitorIncidents> {
  return parseIncidents(await api(monitorPath(id, "/incidents"), { signal }));
}

export type MonitorView =
  | { found: false }
  | {
      found: true;
      monitor: Monitor;
      pings: Ping[];
      incidents: MonitorIncidents;
      projects: Project[];
      channels: Channel[];
    };

export async function loadMonitorView(id: string, signal?: AbortSignal): Promise<MonitorView> {
  let monitor: Monitor;
  try {
    monitor = await getMonitor(id, signal);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { found: false };
    throw error;
  }
  const [pings, incidents, projects, channels] = await Promise.all([
    listPings(monitor.id, signal),
    listIncidents(monitor.id, signal),
    listProjects(signal),
    listChannels(signal),
  ]);
  return { found: true, monitor, pings, incidents, projects, channels };
}
