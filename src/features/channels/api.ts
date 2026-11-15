import { api } from "@/lib/api";
import {
  parseChannel,
  parseChannels,
  type Channel,
  type ChannelConfig,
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
  input: { name: string; config: ChannelConfig; enabled: boolean },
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
