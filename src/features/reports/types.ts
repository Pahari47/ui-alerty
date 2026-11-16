import { isRecord, missing, requireString } from "@/lib/parse";

export const REPORT_CADENCES = ["off", "weekly", "monthly"] as const;

export type ReportCadence = (typeof REPORT_CADENCES)[number];

export type Workspace = {
  id: string;
  name: string;
  report: ReportCadence;
};

function requireReport(value: unknown): ReportCadence {
  if (value === "off" || value === "weekly" || value === "monthly") return value;
  missing("report");
}

function requirePresentString(record: Record<string, unknown>, field: string): string {
  const value = requireString(record, field);
  if (value.length === 0) missing(field);
  return value;
}

export function parseWorkspace(value: unknown): Workspace {
  if (!isRecord(value)) missing("workspace");
  return {
    id: requirePresentString(value, "id"),
    name: requirePresentString(value, "name"),
    report: requireReport(value.report),
  };
}
