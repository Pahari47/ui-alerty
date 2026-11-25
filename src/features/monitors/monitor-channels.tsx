"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { EmptyState } from "@/components/ui/empty-state";
import { CheckboxField } from "@/components/ui/field";
import { ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import { listChannelGroups } from "@/features/channels/api";
import { ChannelMark } from "@/features/channels/channel-icons";
import type { Channel, ChannelGroup } from "@/features/channels/types";
import { channelTypeLabel } from "@/features/channels/validation";
import { updateMonitorChannels, updateMonitorGroups } from "@/features/monitors/api";
import type { Monitor } from "@/features/monitors/types";

const SAVED_NOTE = "Down and recovery use these channels.";
const SILENT_NOTE = "Down and recovery are still recorded. No alert is sent.";
const DISABLED_HINT = "Disabled on the channels page, so it is skipped.";
const GROUP_NOTE =
  "Turning a group on selects every channel in it. A channel selected on its own stays on when the group is removed.";

function usesDefaultChannels(monitor: Monitor): boolean {
  return !monitor.channels_customized && monitor.group_ids.length === 0;
}

function attachedGroups(monitor: Monitor, groups: readonly ChannelGroup[]): ChannelGroup[] {
  if (monitor.group_ids.length === 0) return [];
  const attached = new Set(monitor.group_ids);
  return groups.filter((group) => attached.has(group.id));
}

function groupsSelecting(monitor: Monitor, channelId: string, groups: readonly ChannelGroup[]): ChannelGroup[] {
  if (monitor.channel_ids.includes(channelId) || usesDefaultChannels(monitor)) return [];
  return attachedGroups(monitor, groups).filter((group) => group.channel_ids.includes(channelId));
}

export function channelSelected(
  monitor: Monitor,
  channel: Channel,
  groups: readonly ChannelGroup[] = [],
): boolean {
  if (usesDefaultChannels(monitor)) return channel.enabled;
  if (monitor.channel_ids.includes(channel.id)) return true;
  return attachedGroups(monitor, groups).some((group) => group.channel_ids.includes(channel.id));
}

function explicitChannelIds(
  monitor: Monitor,
  channels: readonly Channel[],
  channelId: string,
  checked: boolean,
  groups: readonly ChannelGroup[],
): string[] {
  const snapshot = usesDefaultChannels(monitor);
  const selected = new Set<string>();
  for (const channel of channels) {
    if (!channel.enabled) continue;
    if (groupsSelecting(monitor, channel.id, groups).length > 0) continue;
    const currently = snapshot ? true : monitor.channel_ids.includes(channel.id);
    const on = channel.id === channelId ? checked : currently;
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

function alertsWillSend(
  monitor: Monitor,
  channels: readonly Channel[],
  groups: readonly ChannelGroup[],
): boolean {
  return channels.some((channel) => channel.enabled && channelSelected(monitor, channel, groups));
}

function groupHint(names: readonly string[]): string | undefined {
  if (names.length === 0) return undefined;
  if (names.length === 1) return `Selected by ${names[0]}.`;
  if (names.length === 2) return `Selected by ${names[0]} and ${names[1]}.`;
  return `Selected by ${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}.`;
}

function channelHint(channel: Channel, viaGroups: readonly ChannelGroup[]): string | undefined {
  const parts = [groupHint(viaGroups.map((group) => group.name))];
  if (!channel.enabled) parts.push(DISABLED_HINT);
  const text = parts.filter((part): part is string => Boolean(part)).join(" ");
  return text.length > 0 ? text : undefined;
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
  const { state: groupsState, retry: retryGroups } = useClientResource(
    "channel-groups",
    listChannelGroups,
  );
  const groups = groupsState.status === "ready" ? groupsState.data : [];
  const groupsOutstanding = monitor.group_ids.length > 0 && groupsState.status !== "ready";
  const notify = useToast();
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  const [pressed, setPressed] = useState<Record<string, boolean>>({});
  const [flash, setFlash] = useState<{ id: string; on: boolean; token: number } | null>(null);
  const flashToken = useRef(0);
  const flashTimer = useRef<number | null>(null);

  useLayoutEffect(() => {
    return () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    };
  }, []);

  function showStatus(channelId: string, on: boolean) {
    const token = flashToken.current + 1;
    flashToken.current = token;
    setFlash({ id: channelId, on, token });
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => {
      setFlash((current) => (current?.token === token ? null : current));
    }, 900);
  }

  async function commit(run: () => Promise<Monitor>, fallback: string): Promise<boolean> {
    if (pendingRef.current) return false;
    pendingRef.current = true;
    setPending(true);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await run();
      if (request !== requestRef.current) return false;
      onMonitor(updated);
      pendingRef.current = false;
      setPending(false);
      return true;
    } catch (caught) {
      if (request !== requestRef.current) return false;
      notify?.error(messageOf(caught, fallback));
      pendingRef.current = false;
      setPending(false);
      return false;
    }
  }

  function clearPressed(channelId: string) {
    setPressed((current) => {
      if (!(channelId in current)) return current;
      const next = { ...current };
      delete next[channelId];
      return next;
    });
  }

  function saveChannel(channelId: string, checked: boolean) {
    const channel = channels.find((item) => item.id === channelId);
    if (!channel?.enabled) return;
    if (groupsSelecting(monitor, channelId, groups).length > 0) return;
    setPressed((current) => ({ ...current, [channelId]: checked }));
    showStatus(channelId, checked);
    void commit(
      () => updateMonitorChannels(id, explicitChannelIds(monitor, channels, channelId, checked, groups)),
      "Could not save alert channels.",
    ).then(() => {
      clearPressed(channelId);
    });
  }

  function saveGroup(groupId: string, checked: boolean) {
    const next = checked
      ? monitor.group_ids.includes(groupId)
        ? monitor.group_ids
        : [...monitor.group_ids, groupId]
      : monitor.group_ids.filter((item) => item !== groupId);
    void commit(() => updateMonitorGroups(id, next), "Could not save channel groups.");
  }

  return (
    <section aria-labelledby={titleId} aria-busy={pending || undefined} className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 id={titleId} className="text-xl font-semibold text-text">
          Alert channels
        </h2>
        <p className="mt-1 max-w-[65ch] text-sm leading-6 text-text-muted">
          Choose where a down alert and a recovery alert go.
        </p>
      </div>
      <div>
        {channels.length > 0 && groupsState.status === "loading" && groupsOutstanding ? (
          <div aria-busy="true" className="flex flex-col gap-3">
            <p role="status" className="sr-only">
              Loading channel groups
            </p>
            <div className="h-4 w-2/3 max-w-full rounded-md bg-text/10 motion-safe:animate-pulse" />
            <div className="h-4 w-1/2 max-w-full rounded-md bg-text/10 motion-safe:animate-pulse" />
          </div>
        ) : null}
        {channels.length > 0 && groupsState.status === "error" ? (
          <ErrorState message={groupsState.message} onRetry={retryGroups} />
        ) : null}
        {channels.length === 0 ? (
          <EmptyState
            title="No channels yet"
            description="Create an email, Slack, Discord, Microsoft Teams, Telegram, ntfy, PagerDuty, Apprise, or webhook channel, then select it here."
            action={
              <Link href="/channels" className={buttonClass()}>
                Create a channel
              </Link>
            }
          />
        ) : groupsOutstanding ? null : (
          <div className="flex flex-col gap-5">
            {groups.length > 0 ? (
              <div className="flex flex-col gap-3">
                <p className="max-w-[65ch] text-sm leading-6 text-text-muted">{GROUP_NOTE}</p>
                <ul className="flex flex-col gap-1">
                  {groups.map((group) => (
                    <li key={group.id}>
                      <CheckboxField
                        id={`monitor-group-${group.id}`}
                        label={group.name}
                        checked={monitor.group_ids.includes(group.id)}
                        disabled={pending}
                        hint={group.channel_ids.length === 0 ? "No channels in this group." : undefined}
                        onChange={(checked) => saveGroup(group.id, checked)}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <ul
              className={
                groups.length > 0
                  ? "flex flex-wrap gap-2 border-t border-border pt-5"
                  : "flex flex-wrap gap-2"
              }
            >
              {channels.map((channel) => {
                const viaGroups = groupsSelecting(monitor, channel.id, groups);
                const on = pressed[channel.id] ?? channelSelected(monitor, channel, groups);
                const status = flash?.id === channel.id ? (flash.on ? "On" : "Off") : null;
                const hint = channelHint(channel, viaGroups);
                const locked = !channel.enabled || viaGroups.length > 0;
                return (
                  <li key={channel.id}>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={`${channel.name}, ${channelTypeLabel(channel.type)}. ${on ? "On" : "Off"}`}
                      title={hint}
                      disabled={pending || locked}
                      className="flex cursor-pointer flex-col items-center bg-transparent p-1 hover:bg-transparent active:bg-transparent disabled:cursor-not-allowed"
                      onClick={() => saveChannel(channel.id, !on)}
                    >
                      <ChannelMark type={channel.type} active={on} />
                      <span
                        aria-live="polite"
                        className={cx(
                          "mt-1 h-4 text-xs font-medium motion-safe:transition-opacity motion-safe:duration-200",
                          status ? "opacity-100" : "opacity-0",
                          status === "Off" ? "text-text-muted" : "text-text",
                        )}
                      >
                        {status}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="text-sm leading-6 text-text">
              {alertsWillSend(monitor, channels, groups) ? SAVED_NOTE : SILENT_NOTE}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
