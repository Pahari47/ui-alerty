import { isRecord, missing, requireNullableString, requireString } from "@/lib/parse";

export const REPORT_CADENCES = ["off", "weekly", "monthly"] as const;

export type ReportCadence = (typeof REPORT_CADENCES)[number];

export const REMINDER_CADENCES = ["off", "hourly", "daily"] as const;

export type ReminderCadence = (typeof REMINDER_CADENCES)[number];

export type Workspace = {
  id: string;
  name: string;
  report: ReportCadence;
  reminder: ReminderCadence;
  ping_key: string | null;
};

function requireReport(value: unknown): ReportCadence {
  if (value === "off" || value === "weekly" || value === "monthly") return value;
  missing("report");
}

function requireReminder(value: unknown): ReminderCadence {
  if (value === "off" || value === "hourly" || value === "daily") return value;
  missing("reminder");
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
    reminder: requireReminder(value.reminder),
    ping_key: requireNullableString(value, "ping_key"),
  };
}
