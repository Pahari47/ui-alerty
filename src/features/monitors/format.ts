import type { MonitorStatus, PingKind, Schedule } from "@/features/monitors/types";

export function statusLabel(status: MonitorStatus): string {
  switch (status) {
    case "new":
      return "New";
    case "up":
      return "Up";
    case "down":
      return "Down";
    case "paused":
      return "Paused";
  }
}

export function runningStatusLabel(status: MonitorStatus, running: boolean): string {
  const label = statusLabel(status);
  if (!running || status === "paused") return label;
  return `${label} · Running`;
}

export function pingKindLabel(kind: PingKind): string {
  switch (kind) {
    case "success":
      return "Success";
    case "start":
      return "Start";
    case "fail":
      return "Fail";
    case "log":
      return "Log";
  }
}

export function formatDuration(durationMs: number): string {
  const negative = durationMs < 0;
  const text = formatNonNegativeDuration(negative ? -durationMs : durationMs);
  return negative ? `-${text}` : text;
}

function formatNonNegativeDuration(ms: number): string {
  if (ms < 60_000) {
    const seconds = Math.trunc(ms / 1000);
    if (ms % 1000 === 0) return `${seconds}s`;
    const tenth = Math.trunc((ms % 1000) / 100);
    return `${seconds}.${tenth}s`;
  }
  if (ms < 3_600_000) {
    const totalSeconds = Math.trunc(ms / 1000);
    const minutes = Math.trunc(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}m ${seconds}s`;
  }
  const totalMinutes = Math.trunc(ms / 60_000);
  const hours = Math.trunc(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function pingHistoryLabel(
  kind: PingKind,
  durationMs: number | null,
  exitCode: number | null,
): string {
  const label = kind === "fail" && exitCode !== null ? `Exit ${exitCode}` : pingKindLabel(kind);
  if ((kind !== "success" && kind !== "fail") || durationMs === null) return label;
  return `${label} · ${formatDuration(durationMs)}`;
}

export function scheduleInWords(schedule: Schedule): string {
  if (schedule.type === "cron") {
    return `Cron ${schedule.expression} in ${schedule.timezone}`;
  }
  const noun =
    schedule.unit === "hours"
      ? schedule.every === 1
        ? "hour"
        : "hours"
      : schedule.every === 1
        ? "minute"
        : "minutes";
  return `Every ${schedule.every} ${noun}`;
}

export function graceInWords(seconds: number): string {
  if (seconds % 86400 === 0) {
    const days = seconds / 86400;
    if (days === 0) return "0 minutes";
    return days === 1 ? "1 day" : `${days} days`;
  }
  if (seconds % 3600 === 0) {
    const hours = seconds / 3600;
    return hours === 1 ? "1 hour" : `${hours} hours`;
  }
  if (seconds % 60 === 0) {
    const minutes = seconds / 60;
    return minutes === 1 ? "1 minute" : `${minutes} minutes`;
  }
  return seconds === 1 ? "1 second" : `${seconds} seconds`;
}
