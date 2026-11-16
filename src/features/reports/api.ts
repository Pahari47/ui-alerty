import { api } from "@/lib/api";
import {
  parseWorkspace,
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
