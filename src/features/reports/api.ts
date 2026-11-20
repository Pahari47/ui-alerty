import { api } from "@/lib/api";
import {
  parseWorkspace,
  type ReminderCadence,
  type ReportCadence,
  type Workspace,
} from "@/features/reports/types";

export async function getWorkspace(signal?: AbortSignal): Promise<Workspace> {
  return parseWorkspace(await api("/v1/workspace", { signal }));
}

export async function updateWorkspaceReport(report: ReportCadence): Promise<Workspace> {
  return parseWorkspace(
    await api("/v1/workspace", {
      method: "PATCH",
      json: { report },
    }),
  );
}

export async function updateWorkspaceReminder(reminder: ReminderCadence): Promise<Workspace> {
  return parseWorkspace(
    await api("/v1/workspace", {
      method: "PATCH",
      json: { reminder },
    }),
  );
}

export async function generatePingKey(): Promise<Workspace> {
  return parseWorkspace(await api("/v1/workspace/ping-key", { method: "POST" }));
}

export async function regeneratePingKey(): Promise<Workspace> {
  return parseWorkspace(await api("/v1/workspace/ping-key/regenerate", { method: "POST" }));
}
