"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/data-card";
import { EmptyState } from "@/components/ui/empty-state";
import { CheckboxField } from "@/components/ui/field";
import { messageOf } from "@/lib/use-client-resource";
import { channelTypeLabel } from "@/features/channels/validation";
import type { Channel } from "@/features/channels/types";
import { updateMonitorChannels } from "@/features/monitors/api";
import type { Monitor } from "@/features/monitors/types";

const SAVED_NOTE = "Down and recovery use these channels.";
const SILENT_NOTE = "Down and recovery are still recorded. No alert is sent.";
const DISABLED_HINT = "Disabled on the channels page, so it is skipped.";

export function channelSelected(monitor: Monitor, channel: Channel): boolean {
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
    <Panel aria-labelledby={titleId} aria-busy={pending || undefined}>
      <PanelHeader id={titleId} title="Alert channels" description="Choose where a down alert and a recovery alert go." />
      <PanelBody>
      {channels.length === 0 ? (
          <EmptyState
            title="No channels yet"
            description="Create an email, Slack, Telegram, or webhook channel, then select it here."
            action={
              <Link href="/channels" className={buttonClass()}>
                Create a channel
              </Link>
            }
          />
      ) : (
        <div className="flex flex-col gap-4">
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
        </div>
      )}
      </PanelBody>
    </Panel>
  );
}
