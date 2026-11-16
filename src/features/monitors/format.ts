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
