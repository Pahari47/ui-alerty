import { api } from "@/lib/api";
import {
  parseChannel,
  parseChannelGroup,
  parseChannelGroups,
  parseChannels,
  type AlertMode,
  type Channel,
  type ChannelConfig,
  type ChannelGroup,
  type ChannelType,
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
