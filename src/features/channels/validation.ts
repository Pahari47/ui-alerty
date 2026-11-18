import type { AlertMode, Channel, ChannelConfig, ChannelType } from "@/features/channels/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ChannelField =
  | "name"
  | "type"
  | "to"
  | "webhook_url"
  | "bot_token"
  | "chat_id"
  | "url"
  | "secret"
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
  "url",
  "secret",
  "enabled",
  "alert_mode",
];

export type ChannelDraft = {
  name: string;
  type: ChannelType;
  enabled: boolean;
  alertMode: AlertMode;
  to: string;
  webhookUrl: string;
  botToken: string;
  chatId: string;
  url: string;
  secret: string;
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
    url: "",
    secret: "",
  };
}

export function draftFromChannel(channel: Channel): ChannelDraft {
  const draft = emptyChannelDraft();
  draft.name = channel.name;
  draft.type = channel.type;
  draft.enabled = channel.enabled;
  draft.alertMode = channel.alert_mode;
  if (channel.type === "email") draft.to = channel.config.to;
  if (channel.type === "slack" || channel.type === "discord") {
    draft.webhookUrl = channel.config.webhook_url;
  }
  if (channel.type === "telegram") {
    draft.botToken = channel.config.bot_token;
    draft.chatId = channel.config.chat_id;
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

export function validateChannelDraft(draft: ChannelDraft): {
  errors: ChannelFieldErrors;
  name: string | null;
  config: ChannelConfig | null;
  alertMode: AlertMode | null;
} {
  const errors: ChannelFieldErrors = {};
  const name = draft.name.trim();
  if (!name) errors.name = "Enter a name.";
  else if (name.length > 200) errors.name = "Name must be between 1 and 200 characters.";

  let config: ChannelConfig | null = null;
  if (draft.type === "email") {
    const to = draft.to.trim();
    if (!to) errors.to = "Enter an email address.";
    else if (!EMAIL_PATTERN.test(to)) errors.to = "Enter a valid email address.";
    else config = { to };
  } else if (draft.type === "slack" || draft.type === "discord") {
    const webhookUrl = draft.webhookUrl.trim();
    if (!isUrl(webhookUrl, ["https:"])) {
      errors.webhook_url = "Enter an https URL.";
    } else {
      config = { webhook_url: webhookUrl };
    }
  } else if (draft.type === "telegram") {
    const botToken = draft.botToken.trim();
    const chatId = draft.chatId.trim();
    if (!botToken) errors.bot_token = "Enter a bot token.";
    if (!chatId) errors.chat_id = "Enter a chat id.";
    if (botToken && chatId) config = { bot_token: botToken, chat_id: chatId };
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

  if (Object.keys(errors).length > 0 || !config) {
    return { errors, name: null, config: null, alertMode: null };
  }
  return { errors, name, config, alertMode: draft.alertMode };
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
    case "telegram":
      return "Telegram";
    case "webhook":
      return "Webhook";
  }
}

export function channelDraftForType(type: ChannelType): ChannelDraft {
  return {
    ...emptyChannelDraft(),
    name: channelTypeLabel(type),
    type,
  };
}
