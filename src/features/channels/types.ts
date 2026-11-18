import {
  isRecord,
  missing,
  requireBoolean,
  requireString,
  requireStringList,
} from "@/lib/parse";

export type ChannelType =
  | "email"
  | "slack"
  | "discord"
  | "msteams"
  | "telegram"
  | "ntfy"
  | "pagerduty"
  | "apprise"
  | "webhook";

export type AlertMode = "down_and_recovery" | "down_only";

const ALERT_MODES = new Set<AlertMode>(["down_and_recovery", "down_only"]);

type ChannelBase = {
  id: string;
  name: string;
  enabled: boolean;
  alert_mode: AlertMode;
  created_at: string;
  updated_at: string;
};

export type EmailChannel = ChannelBase & {
  type: "email";
  config: { to: string };
};

export type SlackChannel = ChannelBase & {
  type: "slack";
  config: { webhook_url: string };
};

export type DiscordChannel = ChannelBase & {
  type: "discord";
  config: { webhook_url: string };
};

export type MsTeamsChannel = ChannelBase & {
  type: "msteams";
  config: { webhook_url: string };
};

export type TelegramChannel = ChannelBase & {
  type: "telegram";
  config: { bot_token: string; chat_id: string };
};

export type NtfyChannel = ChannelBase & {
  type: "ntfy";
  config: { server_url: string; topic: string; token?: string };
};

export type PagerDutyChannel = ChannelBase & {
  type: "pagerduty";
  config: { integration_key: string };
};

export type AppriseChannel = ChannelBase & {
  type: "apprise";
  config: { url: string };
};

export type WebhookChannel = ChannelBase & {
  type: "webhook";
  config: { url: string; secret?: string };
};

export type Channel =
  | EmailChannel
  | SlackChannel
  | DiscordChannel
  | MsTeamsChannel
  | TelegramChannel
  | NtfyChannel
  | PagerDutyChannel
  | AppriseChannel
  | WebhookChannel;

export type ChannelConfig =
  | EmailChannel["config"]
  | SlackChannel["config"]
  | DiscordChannel["config"]
  | MsTeamsChannel["config"]
  | TelegramChannel["config"]
  | NtfyChannel["config"]
  | PagerDutyChannel["config"]
  | AppriseChannel["config"]
  | WebhookChannel["config"];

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

function requireConfig(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) missing("config");
  return value;
}

function requireAlertMode(record: Record<string, unknown>): AlertMode {
  const value = requireString(record, "alert_mode");
  if (!ALERT_MODES.has(value as AlertMode)) missing("alert_mode");
  return value as AlertMode;
}

function optionalConfigString(
  config: Record<string, unknown>,
  key: string,
): string | undefined {
  if (!(key in config) || config[key] === null || config[key] === "") {
    return undefined;
  }
  const value = config[key];
  if (typeof value !== "string") missing(`config.${key}`);
  return value;
}

function parseChannel(value: unknown): Channel {
  if (!isRecord(value)) missing("channel");
  const type = requireString(value, "type");
  if (!CHANNEL_TYPES.has(type as ChannelType)) missing("type");
  const base = {
    id: requireString(value, "id"),
    name: requireString(value, "name"),
    enabled: requireBoolean(value, "enabled"),
    alert_mode: requireAlertMode(value),
    created_at: requireString(value, "created_at"),
    updated_at: requireString(value, "updated_at"),
  };
  const config = requireConfig(value.config);

  if (type === "email") {
    return { ...base, type, config: { to: requireString(config, "to") } };
  }
  if (type === "slack" || type === "discord" || type === "msteams") {
    return {
      ...base,
      type,
      config: { webhook_url: requireString(config, "webhook_url") },
    };
  }
  if (type === "telegram") {
    return {
      ...base,
      type,
      config: {
        bot_token: requireString(config, "bot_token"),
        chat_id: requireString(config, "chat_id"),
      },
    };
  }
  if (type === "ntfy") {
    const token = optionalConfigString(config, "token");
    const parsed = {
      server_url: requireString(config, "server_url"),
      topic: requireString(config, "topic"),
    };
    return {
      ...base,
      type,
      config: token ? { ...parsed, token } : parsed,
    };
  }
  if (type === "pagerduty") {
    return {
      ...base,
      type,
      config: { integration_key: requireString(config, "integration_key") },
    };
  }
  if (type === "apprise") {
    return {
      ...base,
      type,
      config: { url: requireString(config, "url") },
    };
  }
  const secret = optionalConfigString(config, "secret");
  return {
    ...base,
    type: "webhook",
    config: secret
      ? { url: requireString(config, "url"), secret }
      : { url: requireString(config, "url") },
  };
}

export function parseChannels(value: unknown): Channel[] {
  if (!Array.isArray(value)) missing("channels");
  return value.map((item) => parseChannel(item));
}

export type ChannelGroup = {
  id: string;
  name: string;
  channel_ids: string[];
  created_at: string;
  updated_at: string;
};

export function parseChannelGroup(value: unknown): ChannelGroup {
  if (!isRecord(value)) missing("channel group");
  return {
    id: requireString(value, "id"),
    name: requireString(value, "name"),
    channel_ids: requireStringList(value, "channel_ids"),
    created_at: requireString(value, "created_at"),
    updated_at: requireString(value, "updated_at"),
  };
}

export function parseChannelGroups(value: unknown): ChannelGroup[] {
  if (!Array.isArray(value)) missing("channel groups");
  return value.map((item) => parseChannelGroup(item));
}

export { parseChannel };
