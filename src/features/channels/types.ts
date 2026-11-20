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

export type SlackWebhookConfig = { webhook_url: string };

export type SlackConnectedConfig = {
  webhook_url: string;
  team_id: string;
  team_name: string;
  channel_id: string;
  channel_name: string;
};

export type SlackInstallWriteConfig = { install_id: string };

export type SlackInstall = {
  id: string;
  team_id: string;
  team_name: string;
  channel_id: string;
  channel_name: string;
};

export type SlackChannel = ChannelBase & {
  type: "slack";
  config: SlackWebhookConfig | SlackConnectedConfig;
};

export type DiscordWebhookConfig = { webhook_url: string };

export type DiscordBotConfig = {
  guild_id: string;
  guild_name: string;
  channel_id: string;
  channel_name: string;
};

export type DiscordBotWriteConfig = {
  guild_id: string;
  channel_id: string;
};

export type DiscordChannel = ChannelBase & {
  type: "discord";
  config: DiscordWebhookConfig | DiscordBotConfig;
};

export type MsTeamsChannel = ChannelBase & {
  type: "msteams";
  config: { webhook_url: string };
};

export type TelegramChatType = "private" | "group" | "supergroup" | "channel";

export type TelegramLegacyConfig = {
  bot_token: string;
  chat_id: string;
};

export type TelegramConnectedConfig = {
  chat_id: string;
  chat_title: string;
  chat_type: TelegramChatType;
  project_id: string;
  message_thread_id?: string;
};

export type TelegramPending = {
  chat_title: string;
  chat_type: TelegramChatType;
  message_thread_id?: string;
};

export type TelegramChannel = ChannelBase & {
  type: "telegram";
  config: TelegramLegacyConfig | TelegramConnectedConfig;
};

const TELEGRAM_CHAT_TYPES = new Set<TelegramChatType>([
  "private",
  "group",
  "supergroup",
  "channel",
]);

export function isLegacyTelegramConfig(
  config: TelegramLegacyConfig | TelegramConnectedConfig,
): config is TelegramLegacyConfig {
  return "bot_token" in config;
}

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
  | SlackInstallWriteConfig
  | DiscordChannel["config"]
  | DiscordBotWriteConfig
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

function requireConnectUrl(value: unknown): { url: string } {
  if (!isRecord(value)) missing("url");
  const url = requireString(value, "url");
  if (url.trim() === "") missing("url");
  return { url };
}

function nonBlank(config: Record<string, unknown>, key: string): string {
  const value = requireString(config, key);
  if (value.trim() === "") missing(`config.${key}`);
  return value;
}

function parseSlackConfig(
  config: Record<string, unknown>,
): SlackWebhookConfig | SlackConnectedConfig {
  const channelName = config.channel_name;
  if (channelName != null && channelName !== "") {
    if (typeof channelName !== "string") missing("config.channel_name");
    if (channelName.trim() === "") missing("config.channel_name");
    return {
      webhook_url: requireString(config, "webhook_url"),
      team_id: nonBlank(config, "team_id"),
      team_name: nonBlank(config, "team_name"),
      channel_id: nonBlank(config, "channel_id"),
      channel_name: channelName.trim(),
    };
  }
  return { webhook_url: requireString(config, "webhook_url") };
}

function requireTelegramChatType(
  record: Record<string, unknown>,
  field: string,
): TelegramChatType {
  const value = requireString(record, field);
  if (!TELEGRAM_CHAT_TYPES.has(value as TelegramChatType)) missing(field);
  return value as TelegramChatType;
}

function optionalThreadId(record: Record<string, unknown>): string | undefined {
  if (!("message_thread_id" in record)) return undefined;
  const value = record.message_thread_id;
  if (value == null) return undefined;
  if (typeof value !== "string") return undefined;
  return value;
}

function parseTelegramConfig(
  config: Record<string, unknown>,
): TelegramLegacyConfig | TelegramConnectedConfig {
  if (typeof config.bot_token === "string") {
    return {
      bot_token: config.bot_token,
      chat_id: requireString(config, "chat_id"),
    };
  }
  const thread = optionalThreadId(config);
  return {
    chat_id: requireString(config, "chat_id"),
    chat_title: requireString(config, "chat_title"),
    chat_type: requireTelegramChatType(config, "chat_type"),
    project_id: requireString(config, "project_id"),
    ...(thread !== undefined ? { message_thread_id: thread } : {}),
  };
}

function parseDiscordConfig(
  config: Record<string, unknown>,
): DiscordWebhookConfig | DiscordBotConfig {
  const channelId = config.channel_id;
  if (channelId != null && channelId !== "") {
    if (typeof channelId !== "string") missing("config.channel_id");
    return {
      guild_id: requireString(config, "guild_id"),
      guild_name: requireString(config, "guild_name"),
      channel_id: channelId,
      channel_name: requireString(config, "channel_name"),
    };
  }
  return { webhook_url: requireString(config, "webhook_url") };
}

function parseIdNameList(
  value: unknown,
  key: "guilds" | "channels",
): { id: string; name: string }[] {
  if (!isRecord(value)) missing(key);
  const list = value[key];
  if (!Array.isArray(list)) missing(key);
  return list.map((item) => {
    if (!isRecord(item)) missing(key);
    const id = requireString(item, "id");
    const name = requireString(item, "name");
    if (id.trim() === "" || name.trim() === "") missing(key);
    return { id, name };
  });
}

export function parseDiscordConnect(value: unknown): { url: string } {
  return requireConnectUrl(value);
}

export function parseSlackConnect(value: unknown): { url: string } {
  return requireConnectUrl(value);
}

export function parseSlackInstalls(value: unknown): SlackInstall[] {
  if (!isRecord(value)) missing("installs");
  const list = value.installs;
  if (!Array.isArray(list)) missing("installs");
  return list.map((item) => {
    if (!isRecord(item)) missing("installs");
    const id = requireString(item, "id");
    const teamId = requireString(item, "team_id");
    const teamName = requireString(item, "team_name");
    const channelId = requireString(item, "channel_id");
    const channelName = requireString(item, "channel_name");
    if (
      id.trim() === "" ||
      teamId.trim() === "" ||
      teamName.trim() === "" ||
      channelId.trim() === "" ||
      channelName.trim() === ""
    ) {
      missing("installs");
    }
    return {
      id,
      team_id: teamId,
      team_name: teamName,
      channel_id: channelId,
      channel_name: channelName,
    };
  });
}

export function parseDiscordGuilds(value: unknown): { id: string; name: string }[] {
  return parseIdNameList(value, "guilds");
}

export function parseDiscordChannels(value: unknown): { id: string; name: string }[] {
  return parseIdNameList(value, "channels");
}

export function parseTelegramBot(value: unknown): { username: string } {
  if (!isRecord(value)) missing("username");
  const username = requireString(value, "username").trim().replace(/^@+/, "");
  if (username === "") missing("username");
  return { username };
}

export function parseTelegramPending(value: unknown): TelegramPending {
  if (!isRecord(value)) missing("chat_title");
  const thread = optionalThreadId(value);
  return {
    chat_title: requireString(value, "chat_title"),
    chat_type: requireTelegramChatType(value, "chat_type"),
    ...(thread !== undefined ? { message_thread_id: thread } : {}),
  };
}

export function telegramChatTypeLabel(type: TelegramChatType): string {
  if (type === "private") return "Direct message";
  if (type === "channel") return "Channel";
  return "Group";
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
  if (type === "slack") {
    return { ...base, type, config: parseSlackConfig(config) };
  }
  if (type === "msteams") {
    return {
      ...base,
      type,
      config: { webhook_url: requireString(config, "webhook_url") },
    };
  }
  if (type === "discord") {
    return { ...base, type, config: parseDiscordConfig(config) };
  }
  if (type === "telegram") {
    return { ...base, type, config: parseTelegramConfig(config) };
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
