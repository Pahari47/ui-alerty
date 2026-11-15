function parsed(value: string): Date | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function formatExact(value: string): string {
  const date = parsed(value);
  if (!date) return value;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
    timeStyle: "long",
  }).format(date);
}

export function formatLocal(value: string): string {
  const date = parsed(value);
  if (!date) return value;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

const RELATIVE_UNITS: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 60 * 60 * 24 * 365],
  ["month", 60 * 60 * 24 * 30],
  ["week", 60 * 60 * 24 * 7],
  ["day", 60 * 60 * 24],
  ["hour", 60 * 60],
  ["minute", 60],
  ["second", 1],
];

export function formatRelative(value: string, now = Date.now()): string {
  const date = parsed(value);
  if (!date) return value;
  const deltaSeconds = Math.round((date.getTime() - now) / 1000);
  const elapsed = Math.abs(deltaSeconds);
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  for (const [unit, size] of RELATIVE_UNITS) {
    if (elapsed >= size || unit === "second") {
      return formatter.format(Math.round(deltaSeconds / size), unit);
    }
  }
  return formatter.format(0, "second");
}
