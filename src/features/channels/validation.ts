import {
  isLegacyTelegramConfig,
  type AlertMode,
  type Channel,
  type ChannelConfig,
  type ChannelType,
} from "@/features/channels/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NTFY_TOPIC_PATTERN = /^[-_A-Za-z0-9]{1,64}$/;
const NTFY_SERVER_DEFAULT = "https://ntfy.sh";

export type ChannelField =
  | "name"
  | "type"
  | "to"
  | "webhook_url"
  | "bot_token"
  | "chat_id"
  | "server_url"
  | "topic"
  | "token"
  | "integration_key"
  | "url"
  | "secret"
  | "guild_id"
  | "channel_id"
  | "install_id"
  | "enabled"
  | "alert_mode";

export type ChannelFieldErrors = Partial<Record<ChannelField, string>>;

export const CHANNEL_FIELDS: readonly ChannelField[] = [
  "name",
  "type",
  "to",
  "webhook_url",
  "bot_token",
  "chat_id",
  "server_url",
  "topic",
  "token",
  "integration_key",
  "url",
  "secret",
  "guild_id",
  "channel_id",
  "install_id",
  "enabled",
  "alert_mode",
];

export const SAVED_SLACK_DESTINATION = "slack-current";

export type DiscordDraftKind = "bot" | "webhook";

export type SlackDraftKind = "connect" | "webhook";

export type TelegramDraftKind = "legacy" | "connected";

export type ChannelDraft = {
  name: string;
  type: ChannelType;
  enabled: boolean;
  alertMode: AlertMode;
  to: string;
  webhookUrl: string;
  botToken: string;
  chatId: string;
  serverUrl: string;
  topic: string;
  token: string;
  integrationKey: string;
  url: string;
  secret: string;
  discordKind: DiscordDraftKind;
  guildId: string;
  channelId: string;
  slackKind: SlackDraftKind;
  installId: string;
  slackBaseline: string;
  slackChannelId: string;
  slackTeamId: string;
  slackChannelName: string;
  slackTeamName: string;
  telegramKind: TelegramDraftKind;
};

export function emptyChannelDraft(): ChannelDraft {
  return {
    name: "",
    type: "email",
    enabled: true,
    alertMode: "down_and_recovery",
    to: "",
    webhookUrl: "",
    botToken: "",
    chatId: "",
    serverUrl: "",
    topic: "",
    token: "",
    integrationKey: "",
    url: "",
    secret: "",
    discordKind: "bot",
    guildId: "",
    channelId: "",
    slackKind: "connect",
    installId: "",
    slackBaseline: "",
    slackChannelId: "",
    slackTeamId: "",
    slackChannelName: "",
    slackTeamName: "",
    telegramKind: "legacy",
  };
}

export function draftFromChannel(channel: Channel): ChannelDraft {
  const draft = emptyChannelDraft();
  draft.name = channel.name;
  draft.type = channel.type;
  draft.enabled = channel.enabled;
  draft.alertMode = channel.alert_mode;
  if (channel.type === "email") draft.to = channel.config.to;
  if (channel.type === "slack") {
    if ("channel_name" in channel.config) {
      draft.slackKind = "connect";
      draft.slackChannelId = channel.config.channel_id;
      draft.slackTeamId = channel.config.team_id;
      draft.slackChannelName = channel.config.channel_name;
      draft.slackTeamName = channel.config.team_name;
      draft.installId = SAVED_SLACK_DESTINATION;
      draft.slackBaseline = SAVED_SLACK_DESTINATION;
    } else {
      draft.slackKind = "webhook";
      draft.webhookUrl = channel.config.webhook_url;
    }
  }
  if (channel.type === "msteams") {
    draft.webhookUrl = channel.config.webhook_url;
  }
  if (channel.type === "discord") {
    if ("webhook_url" in channel.config) {
      draft.discordKind = "webhook";
      draft.webhookUrl = channel.config.webhook_url;
    } else {
      draft.discordKind = "bot";
      draft.guildId = channel.config.guild_id;
      draft.channelId = channel.config.channel_id;
    }
  }
  if (channel.type === "telegram") {
    if (isLegacyTelegramConfig(channel.config)) {
      draft.telegramKind = "legacy";
      draft.botToken = channel.config.bot_token;
      draft.chatId = channel.config.chat_id;
    } else {
      draft.telegramKind = "connected";
    }
  }
  if (channel.type === "ntfy") {
    draft.serverUrl = channel.config.server_url;
    draft.topic = channel.config.topic;
    draft.token = channel.config.token ?? "";
  }
  if (channel.type === "pagerduty") {
    draft.integrationKey = channel.config.integration_key;
  }
  if (channel.type === "apprise") {
    draft.url = channel.config.url;
  }
  if (channel.type === "webhook") {
    draft.url = channel.config.url;
    draft.secret = channel.config.secret ?? "";
  }
  return draft;
}

function isUrl(value: string, protocols: string[]): boolean {
  try {
    const url = new URL(value);
    return protocols.includes(url.protocol) && url.hostname.length > 0;
  } catch {
    return false;
  }
}

function ntfyServerUrl(value: string): { serverUrl: string } | { error: string } {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { error: "Enter an http or https URL." };
  }
  if ((url.protocol !== "http:" && url.protocol !== "https:") || url.hostname.length === 0) {
    return { error: "Enter an http or https URL." };
  }
  if (url.username || url.password) {
    return { error: "Enter a server URL without a username or password." };
  }
  if (url.search || url.hash) {
    return { error: "Enter a server URL without a query." };
  }
  if (url.pathname !== "/" && url.pathname !== "") {
    return { error: "Enter a server URL without a path." };
  }
  return { serverUrl: value.replace(/\/+$/, "") };
}

export function slackDestinationLabel(channelName: string, teamName: string): string {
  const name = channelName.trim().replace(/^#/, "");
  return `#${name} · ${teamName.trim()}`;
}

export function validateChannelDraft(
  draft: ChannelDraft,
  mode: "create" | "update" = "create",
): {
  errors: ChannelFieldErrors;
  name: string | null;
  config: ChannelConfig | null;
  alertMode: AlertMode | null;
  omitConfig: boolean;
} {
  const errors: ChannelFieldErrors = {};
  const name = draft.name.trim();
  if (!name) errors.name = "Enter a name.";
  else if (name.length > 200) errors.name = "Name must be between 1 and 200 characters.";

  let config: ChannelConfig | null = null;
  let omitConfig = false;
  if (draft.type === "email") {
    const to = draft.to.trim();
    if (!to) errors.to = "Enter an email address.";
    else if (!EMAIL_PATTERN.test(to)) errors.to = "Enter a valid email address.";
    else config = { to };
  } else if (draft.type === "slack") {
    if (draft.slackKind === "webhook") {
      const webhookUrl = draft.webhookUrl.trim();
      if (!isUrl(webhookUrl, ["https:"])) {
        errors.webhook_url = "Enter an https URL.";
      } else {
        config = { webhook_url: webhookUrl };
      }
    } else {
      const installId = draft.installId.trim();
      const sameDestination =
        mode === "update" &&
        draft.slackBaseline !== "" &&
        installId === draft.slackBaseline;
      if (installId === "" || (installId === SAVED_SLACK_DESTINATION && mode !== "update")) {
        errors.install_id = "Choose a channel.";
      } else if (installId === SAVED_SLACK_DESTINATION) {
        if (draft.slackChannelName.trim() === "") errors.install_id = "Choose a channel.";
        else omitConfig = true;
      } else if (sameDestination) {
        omitConfig = true;
      } else {
        config = { install_id: installId };
      }
    }
  } else if (draft.type === "msteams") {
    const webhookUrl = draft.webhookUrl.trim();
    if (!isUrl(webhookUrl, ["https:"])) {
      errors.webhook_url = "Enter an https URL.";
    } else {
      config = { webhook_url: webhookUrl };
    }
  } else if (draft.type === "discord") {
    if (draft.discordKind === "webhook") {
      const webhookUrl = draft.webhookUrl.trim();
      if (!isUrl(webhookUrl, ["https:"])) {
        errors.webhook_url = "Enter an https URL.";
      } else {
        config = { webhook_url: webhookUrl };
      }
    } else {
      const guildId = draft.guildId.trim();
      const channelId = draft.channelId.trim();
      if (!guildId) errors.guild_id = "Choose a server.";
      if (!channelId) errors.channel_id = "Choose a channel.";
      if (guildId && channelId) config = { guild_id: guildId, channel_id: channelId };
    }
  } else if (draft.type === "telegram") {
    if (draft.telegramKind === "connected") {
      omitConfig = true;
    } else {
      const botToken = draft.botToken.trim();
      const chatId = draft.chatId.trim();
      if (!botToken) errors.bot_token = "Enter a bot token.";
      if (!chatId) errors.chat_id = "Enter a chat id.";
      if (botToken && chatId) config = { bot_token: botToken, chat_id: chatId };
    }
  } else if (draft.type === "ntfy") {
    const topic = draft.topic.trim();
    const server = ntfyServerUrl(draft.serverUrl.trim());
    if (!topic) errors.topic = "Enter a topic.";
    else if (!NTFY_TOPIC_PATTERN.test(topic)) {
      errors.topic = "Use 1 to 64 letters, numbers, hyphens, or underscores.";
    }
    if ("error" in server) errors.server_url = server.error;
    if (!errors.topic && !errors.server_url && "serverUrl" in server) {
      const token = draft.token.trim();
      config = token
        ? { server_url: server.serverUrl, topic, token }
        : { server_url: server.serverUrl, topic };
    }
  } else if (draft.type === "pagerduty") {
    const integrationKey = draft.integrationKey;
    if (!integrationKey) errors.integration_key = "Enter an integration key.";
    else if (/\s/.test(integrationKey)) {
      errors.integration_key = "Enter an integration key with no whitespace.";
    } else if (integrationKey.length > 64) {
      errors.integration_key = "Use 1 to 64 characters.";
    } else {
      config = { integration_key: integrationKey };
    }
  } else if (draft.type === "apprise") {
    const url = draft.url.trim();
    if (!url) errors.url = "Enter an Apprise URL.";
    else config = { url };
  } else {
    const url = draft.url.trim();
    const secret = draft.secret.trim();
    if (!isUrl(url, ["https:", "http:"])) {
      errors.url = "Enter an http or https URL.";
    } else if (secret) {
      config = { url, secret };
    } else {
      config = { url };
    }
  }

  if (Object.keys(errors).length > 0 || (!config && !omitConfig)) {
    return { errors, name: null, config: null, alertMode: null, omitConfig: false };
  }
  return { errors, name, config, alertMode: draft.alertMode, omitConfig };
}

export function slackConnectIncomplete(draft: ChannelDraft): boolean {
  if (draft.type !== "slack" || draft.slackKind !== "connect") return false;
  if (draft.name.trim() === "") return true;
  const installId = draft.installId.trim();
  if (installId === "") return true;
  if (installId === SAVED_SLACK_DESTINATION) return draft.slackChannelName.trim() === "";
  return false;
}

export function discordBotIncomplete(draft: ChannelDraft): boolean {
  return (
    draft.type === "discord" &&
    draft.discordKind === "bot" &&
    (draft.name.trim() === "" || draft.guildId.trim() === "" || draft.channelId.trim() === "")
  );
}

export function alertModeLabel(mode: AlertMode): string {
  if (mode === "down_and_recovery") return "Down and recovery";
  return "Down only";
}

export function channelTypeLabel(type: ChannelType): string {
  switch (type) {
    case "email":
      return "Email";
    case "slack":
      return "Slack";
    case "discord":
      return "Discord";
    case "msteams":
      return "Microsoft Teams";
    case "telegram":
      return "Telegram";
    case "ntfy":
      return "ntfy";
    case "pagerduty":
      return "PagerDuty";
    case "apprise":
      return "Apprise";
    case "webhook":
      return "Webhook";
  }
}

export function channelDraftForType(type: ChannelType): ChannelDraft {
  const draft: ChannelDraft = {
    ...emptyChannelDraft(),
    name: channelTypeLabel(type),
    type,
  };
  if (type === "ntfy") draft.serverUrl = NTFY_SERVER_DEFAULT;
  return draft;
}
