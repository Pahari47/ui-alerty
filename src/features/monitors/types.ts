import type { ChannelType } from "@/features/channels/types";
import {
  isRecord,
  missing,
  requireBoolean,
  requireInteger,
  requireNullableInteger,
  requireNullableString,
  requireString,
  requireStringList,
} from "@/lib/parse";

export type MonitorStatus = "new" | "up" | "down" | "paused";

export type TagBadge = {
  tag: string;
  badge_url: string;
};

export type IntervalSchedule = {
  type: "interval";
  every: number;
  unit: "minutes" | "hours";
};

export type CronSchedule = {
  type: "cron";
  expression: string;
  timezone: string;
};

export type Schedule = IntervalSchedule | CronSchedule;

export type AlertChannel = {
  id: string;
  name: string;
  type: ChannelType;
  enabled: boolean;
};

export type Monitor = {
  id: string;
  name: string;
  status: MonitorStatus;
  running: boolean;
  project_id: string | null;
  project_name: string | null;
  tags: string[];
  tag_badges: TagBadge[];
  grace_period_seconds: number;
  schedule: Schedule;
  ping_token: string;
  ping_url: string;
  slug: string | null;
  slug_ping_url: string | null;
  badge_token: string;
  badge_url: string;
  next_expected_at: string | null;
  last_ping_at: string | null;
  created_at: string;
  updated_at: string;
  channels_customized: boolean;
  channel_ids: string[];
  group_ids: string[];
  alert_channels: AlertChannel[];
  only_post: boolean;
  description: string | null;
  keyword_filtering: boolean;
  failure_keywords: string;
  success_keywords: string;
  start_keywords: string;
  keyword_no_match: KeywordNoMatch;
};

export type KeywordNoMatch = "failure" | "ignore";

export type KeywordFilterBody = {
  keyword_filtering: boolean;
  failure_keywords: string;
  success_keywords: string;
  start_keywords: string;
  keyword_no_match: KeywordNoMatch;
};

export type PingKind = "success" | "start" | "fail" | "log" | "ignored";

export type Ping = {
  id: string;
  kind: PingKind;
  received_at: string;
  body: string | null;
  duration_ms: number | null;
  exit_code: number | null;
};

export type Incident = {
  id: string;
  started_at: string;
  resolved_at: string | null;
};

export type MonthDowntime = {
  starts_at: string;
  incident_count: number;
  downtime_seconds: number;
  uptime_percent: number;
};

export type MonitorIncidents = {
  current_month: MonthDowntime;
  previous_month: MonthDowntime;
  incidents: Incident[];
};

export type CreateMonitorBody = {
  name: string;
  grace_period_seconds: number;
  project_id: string;
  tags: string[];
  schedule: Schedule;
  description?: string;
  slug?: string;
};

export type UpdateMonitorBody = {
  name?: string;
  only_post?: boolean;
  project_id?: string;
  description?: string | null;
} & Partial<KeywordFilterBody>;

const STATUSES = new Set<MonitorStatus>(["new", "up", "down", "paused"]);
const PING_KINDS = new Set<PingKind>(["success", "start", "fail", "log", "ignored"]);
const KEYWORD_NO_MATCH = new Set<KeywordNoMatch>(["failure", "ignore"]);
const CHANNEL_TYPES = new Set<ChannelType>([
  "email",
  "slack",
  "discord",
  "msteams",
  "telegram",
  "ntfy",
  "pagerduty",
  "apprise",
  "webhook",
]);

function parseTagBadges(value: unknown): TagBadge[] {
  if (!Array.isArray(value)) missing("tag_badges");
  return value.map((item) => {
    if (!isRecord(item)) missing("tag_badges");
    if (typeof item.tag !== "string") missing("tag_badges.tag");
    if (typeof item.badge_url !== "string") missing("tag_badges.badge_url");
    return { tag: item.tag, badge_url: item.badge_url };
  });
}

function parseAlertChannels(value: unknown): AlertChannel[] {
  if (!Array.isArray(value)) missing("alert_channels");
  return value.map((item) => {
    if (!isRecord(item)) missing("alert_channels");
    if (typeof item.id !== "string") missing("alert_channels.id");
    if (typeof item.name !== "string") missing("alert_channels.name");
    const type = item.type;
    if (typeof type !== "string" || !CHANNEL_TYPES.has(type as ChannelType)) missing("alert_channels.type");
    if (typeof item.enabled !== "boolean") missing("alert_channels.enabled");
    return {
      id: item.id,
      name: item.name,
      type: type as ChannelType,
      enabled: item.enabled,
    };
  });
}

function parseSchedule(value: unknown): Schedule {
  if (!isRecord(value)) missing("schedule");
  const type = requireString(value, "type");
  if (type === "interval") {
    const unit = requireString(value, "unit");
    if (unit !== "minutes" && unit !== "hours") missing("schedule.unit");
    return { type, every: requireInteger(value, "every"), unit };
  }
  if (type === "cron") {
    return {
      type,
      expression: requireString(value, "expression"),
      timezone: requireString(value, "timezone"),
    };
  }
  missing("schedule.type");
}

export function parseMonitor(value: unknown): Monitor {
  if (!isRecord(value)) missing("monitor");
  const status = requireString(value, "status");
  if (!STATUSES.has(status as MonitorStatus)) missing("status");
  return {
    id: requireString(value, "id"),
    name: requireString(value, "name"),
    status: status as MonitorStatus,
    running: requireBoolean(value, "running"),
    project_id: requireNullableString(value, "project_id"),
    project_name: requireNullableString(value, "project_name"),
    tags: requireStringList(value, "tags"),
    tag_badges: parseTagBadges(value.tag_badges),
    grace_period_seconds: requireInteger(value, "grace_period_seconds"),
    schedule: parseSchedule(value.schedule),
    ping_token: requireString(value, "ping_token"),
    ping_url: requireString(value, "ping_url"),
    slug: requireNullableString(value, "slug"),
    slug_ping_url: requireNullableString(value, "slug_ping_url"),
    badge_token: requireString(value, "badge_token"),
    badge_url: requireString(value, "badge_url"),
    next_expected_at: requireNullableString(value, "next_expected_at"),
    last_ping_at: requireNullableString(value, "last_ping_at"),
    created_at: requireString(value, "created_at"),
    updated_at: requireString(value, "updated_at"),
    channels_customized: requireBoolean(value, "channels_customized"),
    channel_ids: requireStringList(value, "channel_ids"),
    group_ids: requireStringList(value, "group_ids"),
    alert_channels: parseAlertChannels(value.alert_channels),
    only_post: requireBoolean(value, "only_post"),
    description: requireNullableString(value, "description"),
    keyword_filtering: requireBoolean(value, "keyword_filtering"),
    failure_keywords: requireString(value, "failure_keywords"),
    success_keywords: requireString(value, "success_keywords"),
    start_keywords: requireString(value, "start_keywords"),
    keyword_no_match: parseKeywordNoMatch(value),
  };
}

function parseKeywordNoMatch(value: Record<string, unknown>): KeywordNoMatch {
  const match = requireString(value, "keyword_no_match");
  if (!KEYWORD_NO_MATCH.has(match as KeywordNoMatch)) missing("keyword_no_match");
  return match as KeywordNoMatch;
}

export function parseMonitors(value: unknown): Monitor[] {
  if (!Array.isArray(value)) missing("monitors");
  return value.map((item) => parseMonitor(item));
}

export function parsePings(value: unknown): Ping[] {
  if (!Array.isArray(value)) missing("pings");
  return value.map((item) => {
    if (!isRecord(item)) missing("ping");
    const kind = requireString(item, "kind");
    if (!PING_KINDS.has(kind as PingKind)) missing("ping.kind");
    return {
      id: requireString(item, "id"),
      kind: kind as PingKind,
      received_at: requireString(item, "received_at"),
      body: requireNullableString(item, "body"),
      duration_ms: requireNullableInteger(item, "duration_ms"),
      exit_code: requireNullableInteger(item, "exit_code"),
    };
  });
}

function requireFiniteNumber(record: Record<string, unknown>, field: string): number {
  const value = record[field];
  if (typeof value !== "number" || !Number.isFinite(value)) missing(field);
  return value;
}

function parseMonthDowntime(value: unknown, field: string): MonthDowntime {
  if (!isRecord(value)) missing(field);
  return {
    starts_at: requireString(value, "starts_at"),
    incident_count: requireInteger(value, "incident_count"),
    downtime_seconds: requireFiniteNumber(value, "downtime_seconds"),
    uptime_percent: requireFiniteNumber(value, "uptime_percent"),
  };
}

function parseIncidentRows(value: unknown): Incident[] {
  if (!Array.isArray(value)) missing("incidents");
  return value.map((item) => {
    if (!isRecord(item)) missing("incident");
    return {
      id: requireString(item, "id"),
      started_at: requireString(item, "started_at"),
      resolved_at: requireNullableString(item, "resolved_at"),
    };
  });
}

export function parseIncidents(value: unknown): MonitorIncidents {
  if (!isRecord(value)) missing("incidents");
  return {
    current_month: parseMonthDowntime(value.current_month, "current_month"),
    previous_month: parseMonthDowntime(value.previous_month, "previous_month"),
    incidents: parseIncidentRows(value.incidents),
  };
}
