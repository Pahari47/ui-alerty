import { api } from "@/lib/api";
import {
  parseChannel,
  parseChannelGroup,
  parseChannelGroups,
  parseChannels,
  parseDiscordChannels,
  parseDiscordConnect,
  parseDiscordGuilds,
  parseSlackConnect,
  parseSlackInstalls,
  parseTelegramBot,
  parseTelegramPending,
  type AlertMode,
  type Channel,
  type ChannelConfig,
  type ChannelGroup,
  type ChannelType,
  type SlackInstall,
  type TelegramPending,
} from "@/features/channels/types";

export async function listChannels(signal?: AbortSignal): Promise<Channel[]> {
  return parseChannels(await api("/v1/channels", { signal }));
}

export async function createChannel(input: {
  name: string;
  type: ChannelType;
  config: ChannelConfig;
  enabled: boolean;
  alert_mode: AlertMode;
}): Promise<Channel> {
  return parseChannel(
    await api("/v1/channels", {
      method: "POST",
      json: input,
    }),
  );
}

export async function updateChannel(
  id: string,
  input: {
    name?: string;
    config?: ChannelConfig;
    enabled?: boolean;
    alert_mode?: AlertMode;
  },
): Promise<Channel> {
  return parseChannel(
    await api(`/v1/channels/${encodeURIComponent(id)}`, {
      method: "PATCH",
      json: input,
    }),
  );
}

export async function deleteChannel(id: string): Promise<void> {
  await api(`/v1/channels/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function testChannel(id: string): Promise<void> {
  await api(`/v1/channels/${encodeURIComponent(id)}/test`, { method: "POST" });
}

export async function slackConnect(): Promise<{ url: string }> {
  return parseSlackConnect(await api("/v1/slack/connect"));
}

export async function listSlackInstalls(signal?: AbortSignal): Promise<SlackInstall[]> {
  return parseSlackInstalls(await api("/v1/slack/installs", { signal }));
}

export async function discordConnect(): Promise<{ url: string }> {
  return parseDiscordConnect(await api("/v1/discord/connect"));
}

export async function listDiscordGuilds(
  signal?: AbortSignal,
): Promise<{ id: string; name: string }[]> {
  return parseDiscordGuilds(await api("/v1/discord/guilds", { signal }));
}

export async function listDiscordChannels(
  guildId: string,
  signal?: AbortSignal,
): Promise<{ id: string; name: string }[]> {
  return parseDiscordChannels(
    await api(`/v1/discord/guilds/${encodeURIComponent(guildId)}/channels`, { signal }),
  );
}

export async function getTelegramBot(signal?: AbortSignal): Promise<{ username: string }> {
  return parseTelegramBot(await api("/v1/telegram/bot", { signal }));
}

export async function getTelegramPending(
  token: string,
  signal?: AbortSignal,
): Promise<TelegramPending> {
  const query = new URLSearchParams({ token });
  return parseTelegramPending(
    await api(`/v1/telegram/pending?${query.toString()}`, { signal }),
  );
}

export async function connectTelegram(input: {
  token: string;
  project_id: string;
  name: string;
}): Promise<void> {
  await api("/v1/telegram/connect", { method: "POST", json: input });
}

export async function listChannelGroups(signal?: AbortSignal): Promise<ChannelGroup[]> {
  return parseChannelGroups(await api("/v1/channel-groups", { signal }));
}

export async function createChannelGroup(input: {
  name: string;
  channel_ids: string[];
}): Promise<ChannelGroup> {
  return parseChannelGroup(
    await api("/v1/channel-groups", {
      method: "POST",
      json: input,
    }),
  );
}

export async function updateChannelGroup(
  id: string,
  input: { name?: string; channel_ids?: string[] },
): Promise<ChannelGroup> {
  return parseChannelGroup(
    await api(`/v1/channel-groups/${encodeURIComponent(id)}`, {
      method: "PATCH",
      json: input,
    }),
  );
}

export async function deleteChannelGroup(id: string): Promise<void> {
  await api(`/v1/channel-groups/${encodeURIComponent(id)}`, { method: "DELETE" });
}
