"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { DataCard } from "@/components/ui/data-card";
import { EmptyState } from "@/components/ui/empty-state";
import { CheckboxField } from "@/components/ui/field";
import { SectionHeader } from "@/components/ui/page";
import { messageOf } from "@/lib/use-client-resource";
import { channelTypeLabel } from "@/features/channels/validation";
import type { Channel } from "@/features/channels/types";
import { updateMonitorChannels } from "@/features/monitors/api";
import type { Monitor } from "@/features/monitors/types";

const SAVED_NOTE = "Down and recovery use these channels.";
const SILENT_NOTE = "Down and recovery are still recorded. No alert is sent.";
const DISABLED_HINT = "Disabled on the channels page, so it is skipped.";

function channelSelected(monitor: Monitor, channel: Channel): boolean {
  if (!monitor.channels_customized) return channel.enabled;
  return monitor.channel_ids.includes(channel.id);
}

function nextMonitorChannelIds(
  monitor: Monitor,
  channels: readonly Channel[],
  channelId: string,
  checked: boolean,
): string[] {
  const selected = new Set<string>();
  for (const channel of channels) {
    if (!channel.enabled) continue;
    const on = channel.id === channelId ? checked : channelSelected(monitor, channel);
    if (on) selected.add(channel.id);
  }
  if (monitor.channels_customized) {
    for (const channel of channels) {
      if (!channel.enabled && monitor.channel_ids.includes(channel.id)) {
        selected.add(channel.id);
      }
    }
  }
  return channels.filter((channel) => selected.has(channel.id)).map((channel) => channel.id);
}

function alertsWillSend(monitor: Monitor, channels: readonly Channel[]): boolean {
  return channels.some((channel) => channel.enabled && channelSelected(monitor, channel));
}

export function MonitorChannels({
  id,
  monitor,
  channels,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  channels: Channel[];
  onMonitor: (monitor: Monitor) => void;
}) {
  const titleId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  async function save(channelId: string, checked: boolean) {
    if (pendingRef.current) return;
    const channel = channels.find((item) => item.id === channelId);
    if (!channel?.enabled) return;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateMonitorChannels(
        id,
        nextMonitorChannelIds(monitor, channels, channelId, checked),
      );
      if (request !== requestRef.current) return;
      onMonitor(updated);
      pendingRef.current = false;
      setPending(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      setError(messageOf(caught, "Could not save alert channels."));
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <section aria-labelledby={titleId} aria-busy={pending || undefined}>
      <SectionHeader id={titleId} title="Alert channels" />
      {channels.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No channels yet"
            description="Create a channel to choose where this monitor sends alerts."
            action={
              <Link href="/channels" className={buttonClass()}>
                Create a channel
              </Link>
            }
          />
        </div>
      ) : (
        <DataCard className="mt-4 flex flex-col gap-4 px-4 py-4 sm:px-5">
          <ul className="flex flex-col gap-1">
            {channels.map((channel) => (
              <li key={channel.id}>
                <CheckboxField
                  id={`monitor-channel-${channel.id}`}
                  label={`${channel.name}, ${channelTypeLabel(channel.type)}`}
                  checked={channelSelected(monitor, channel)}
                  disabled={pending || !channel.enabled}
                  hint={channel.enabled ? undefined : DISABLED_HINT}
                  onChange={(checked) => {
                    void save(channel.id, checked);
                  }}
                />
              </li>
            ))}
          </ul>
            <p className="text-sm leading-6 text-text">
            {alertsWillSend(monitor, channels) ? SAVED_NOTE : SILENT_NOTE}
          </p>
          {error ? (
            <p role="alert" className="text-sm font-medium text-text">
              {error}
            </p>
          ) : null}
        </DataCard>
      )}
    </section>
  );
}
