import type { Schedule } from "@/features/monitors/types";

function shellQuoted(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

export function curlCommand(url: string): string {
  return `curl -fsS -X POST ${shellQuoted(url)}`;
}

export function pythonCommand(url: string): string {
  const literal = JSON.stringify(url);
  return [
    "import urllib.request",
    "",
    "urllib.request.urlopen(",
    "    urllib.request.Request(",
    `        ${literal},`,
    '        data=b"",',
    '        method="POST",',
    "    )",
    ")",
  ].join("\n");
}

export function endpointCommand(url: string, suffix: "/start" | "/fail" | "/log"): string {
  const base = url.endsWith("/") ? url.slice(0, -1) : url;
  return `POST ${base}${suffix}`;
}

function cronCurlCommand(url: string): string {
  const base = url.endsWith("/") ? url : `${url}/`;
  return `curl -fsS -X POST ${shellQuoted(base)}$?`;
}

export function shellCommand(url: string): string {
  return `your-command\n${cronCurlCommand(url)}`;
}

export function shellWithStartCommand(url: string): string {
  const base = url.endsWith("/") ? url.slice(0, -1) : url;
  return [curlCommand(`${base}/start`), "your-command", cronCurlCommand(url)].join("\n");
}

export function cronCommand(
  schedule: Schedule,
  pingUrl: string,
): { expressible: boolean; command: string } {
  const curl = cronCurlCommand(pingUrl);
  if (schedule.type === "cron") {
    return { expressible: true, command: `${schedule.expression} ${curl}` };
  }
  if (schedule.unit === "minutes" && schedule.every > 0 && 60 % schedule.every === 0) {
    return { expressible: true, command: `*/${schedule.every} * * * * ${curl}` };
  }
  if (schedule.unit === "hours" && schedule.every > 0 && 24 % schedule.every === 0) {
    return { expressible: true, command: `0 */${schedule.every} * * * * ${curl}` };
  }
  return { expressible: false, command: curl };
}
