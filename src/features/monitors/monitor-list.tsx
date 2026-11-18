"use client";

import { useId, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ListFilter, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableLink,
  DataTableRow,
  RowChevron,
} from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectField } from "@/components/ui/field";
import { Menu } from "@/components/ui/menu";
import { Page, PageHeader } from "@/components/ui/page";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { Toolbar } from "@/components/ui/toolbar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useClientResource } from "@/lib/use-client-resource";
import { listChannelGroups, listChannels } from "@/features/channels/api";
import { ChannelMark } from "@/features/channels/channel-icons";
import type { Channel, ChannelGroup } from "@/features/channels/types";
import { listMonitors } from "@/features/monitors/api";
import { CopySnippet } from "@/features/monitors/copy-snippet";
import { channelSelected } from "@/features/monitors/monitor-channels";
import { CreateMonitorForm } from "@/features/monitors/create-monitor-form";
import { cronPlainEnglish, intervalInWords, runningStatusLabel, statusLabel } from "@/features/monitors/format";
import { groupMonitors } from "@/features/monitors/group";
import type { Monitor, MonitorStatus } from "@/features/monitors/types";
import { listProjects } from "@/features/projects/api";
import type { Project } from "@/features/projects/types";

type MonitorPageData = {
  monitors: Monitor[];
  projects: Project[];
  channels: Channel[];
};

type ScheduleFilter = "interval" | "cron";

const COUNT_ORDER: MonitorStatus[] = ["up", "down", "new", "paused"];

const STATUS_OPTIONS: Array<{ value: "" | MonitorStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "up", label: "Up" },
  { value: "down", label: "Down" },
  { value: "new", label: "New" },
  { value: "paused", label: "Paused" },
];

const SCHEDULE_OPTIONS: Array<{ value: "" | ScheduleFilter; label: string }> = [
  { value: "", label: "Any schedule" },
  { value: "interval", label: "Interval" },
  { value: "cron", label: "Cron" },
];

async function loadMonitorPage(signal: AbortSignal): Promise<MonitorPageData> {
  const [monitors, projects, channels] = await Promise.all([
    listMonitors(signal),
    listProjects(signal),
    listChannels(signal),
  ]);
  return { monitors, projects, channels };
}

function readStatus(value: string | null): "" | MonitorStatus {
  if (value === "up" || value === "down" || value === "new" || value === "paused") return value;
  return "";
}

function readSchedule(value: string | null): "" | ScheduleFilter {
  if (value === "interval" || value === "cron") return value;
  return "";
}

function scheduleFilterLabel(value: ScheduleFilter): string {
  return value === "interval" ? "Interval" : "Cron";
}

function distinctTags(monitors: readonly Monitor[]): string[] {
  const tags = new Set<string>();
  for (const monitor of monitors) {
    for (const tag of monitor.tags) tags.add(tag);
  }
  return [...tags].sort((left, right) => left.localeCompare(right));
}

function badgeUrlForTag(monitors: readonly Monitor[], tag: string): string | null {
  for (const monitor of monitors) {
    const match = monitor.tag_badges.find((item) => item.tag === tag);
    if (match?.badge_url) return match.badge_url;
  }
  return null;
}

function monitorsInOrder(monitors: Monitor[], projects: Project[]): Monitor[] {
  return groupMonitors(monitors, projects).flatMap((section) => section.monitors);
}

function channelsForMonitor(
  monitor: Monitor,
  channels: readonly Channel[],
  groups: readonly ChannelGroup[],
): Channel[] {
  return channels.filter((channel) => channelSelected(monitor, channel, groups));
}

export function MonitorList() {
  const { state, retry } = useClientResource(loadMonitorPage);
  const { state: groupsState, retry: retryGroups } = useClientResource(listChannelGroups);
  const [createOpen, setCreateOpen] = useState(false);
  const groups = groupsState.status === "ready" ? groupsState.data : [];
  const ready = state.status === "ready";

  return (
    <Page>
      <PageHeader
        title="Monitors"
        description="Heartbeats Alerty is watching. A missed ping marks the monitor down."
        actions={
          ready ? (
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Create monitor
            </Button>
          ) : null
        }
      />
      {state.status === "loading" ? <LoadingSkeleton label="Loading monitors" /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" && groupsState.status === "error" ? (
        <ErrorState message={groupsState.message} onRetry={retryGroups} />
      ) : null}
      {ready ? (
        <MonitorListReady
          monitors={state.data.monitors}
          projects={state.data.projects}
          channels={state.data.channels}
          groups={groups}
          createOpen={createOpen}
          onCreateOpen={() => setCreateOpen(true)}
          onCreateClose={() => setCreateOpen(false)}
        />
      ) : null}
    </Page>
  );
}

function MonitorListReady({
  monitors,
  projects,
  channels,
  groups,
  createOpen,
  onCreateOpen,
  onCreateClose,
}: {
  monitors: Monitor[];
  projects: Project[];
  channels: Channel[];
  groups: ChannelGroup[];
  createOpen: boolean;
  onCreateOpen: () => void;
  onCreateClose: () => void;
}) {
  const searchId = useId();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const status = readStatus(searchParams.get("status"));
  const schedule = readSchedule(searchParams.get("schedule"));
  const channelId = searchParams.get("channel") ?? "";
  const tag = searchParams.get("tag") ?? "";
  const projectId = searchParams.get("project");
  const query = searchParams.get("q") ?? "";
  const tags = distinctTags(monitors);

  function writeQuery(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    const text = next.toString();
    router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false });
  }

  function clearFilters() {
    writeQuery({ status: null, schedule: null, channel: null, tag: null, q: null, project: null });
  }

  const scoped = projectId ? monitors.filter((monitor) => monitor.project_id === projectId) : monitors;
  const needle = query.trim().toLowerCase();
  const selectedChannel = channelId ? channels.find((channel) => channel.id === channelId) : undefined;
  const filtered = scoped.filter((monitor) => {
    if (status && monitor.status !== status) return false;
    if (schedule && monitor.schedule.type !== schedule) return false;
    if (channelId && (!selectedChannel || !channelSelected(monitor, selectedChannel, groups))) return false;
    if (tag && !monitor.tags.includes(tag)) return false;
    if (needle.length === 0) return true;
    return (
      monitor.name.toLowerCase().includes(needle) ||
      monitor.tags.some((item) => item.toLowerCase().includes(needle))
    );
  });
  const ordered = monitorsInOrder(filtered, projects);
  const filtersActive =
    status !== "" ||
    schedule !== "" ||
    channelId !== "" ||
    tag !== "" ||
    needle.length > 0 ||
    projectId !== null;
  const tagBadgeUrl = tag ? badgeUrlForTag(monitors, tag) : null;
  const projectName = projectId ? projects.find((project) => project.id === projectId)?.name : undefined;
  const channelChipLabel = selectedChannel?.name ?? (channelId ? "Unknown channel" : "");

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {monitors.length === 0 ? (
        <EmptyState
          title="No monitors yet"
          description="Create a monitor, then paste its ping command into the job you want watched."
          action={
            <Button type="button" onClick={onCreateOpen}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Create monitor
            </Button>
          }
        />
      ) : (
        <>
          <StatusStrip
            monitors={scoped}
            status={status}
            onStatus={(next) => writeQuery({ status: status === next ? null : next })}
            onClearStatus={() => writeQuery({ status: null })}
          />
          <Toolbar
            searchId={searchId}
            search={query}
            searchPlaceholder="Name or tag"
            quietSearch
            onSearch={(value) => writeQuery({ q: value })}
            onClear={filtersActive ? clearFilters : undefined}
            trailing={
              <MonitorFilterMenu
                status={status}
                schedule={schedule}
                channelId={channelId}
                channels={channels}
                tag={tag}
                tags={tags}
                onStatus={(value) => writeQuery({ status: value === "" ? null : value })}
                onSchedule={(value) => writeQuery({ schedule: value === "" ? null : value })}
                onChannel={(value) => writeQuery({ channel: value === "" ? null : value })}
                onTag={(value) => writeQuery({ tag: value === "" ? null : value })}
              />
            }
          >
            <FilterChips
              status={status}
              schedule={schedule}
              channelLabel={channelChipLabel}
              tag={tag}
              onRemoveStatus={() => writeQuery({ status: null })}
              onRemoveSchedule={() => writeQuery({ schedule: null })}
              onRemoveChannel={() => writeQuery({ channel: null })}
              onRemoveTag={() => writeQuery({ tag: null })}
            />
          </Toolbar>
          {projectId ? (
            <p className="text-sm text-text-muted">
              {projectName ? `Showing monitors in ${projectName}.` : "No monitors belong to that project."}
            </p>
          ) : null}
          {tagBadgeUrl ? <CopySnippet label={`Badge for ${tag}`} code={tagBadgeUrl} compact /> : null}
          {filtered.length === 0 ? (
            <EmptyState
              title="No matching monitors"
              description="Nothing matches these filters. Clear them to see the full list."
              action={
                <Button type="button" variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <MonitorTable monitors={ordered} channels={channels} groups={groups} />
          )}
        </>
      )}
      <Dialog
        open={createOpen}
        title="Create a monitor"
        description="A monitor goes down when a ping does not arrive on schedule."
        onClose={onCreateClose}
        initialFocus="field"
      >
        <CreateMonitorForm projects={projects} />
      </Dialog>
    </div>
  );
}

function StatusStrip({
  monitors,
  status,
  onStatus,
  onClearStatus,
}: {
  monitors: Monitor[];
  status: "" | MonitorStatus;
  onStatus: (status: MonitorStatus) => void;
  onClearStatus: () => void;
}) {
  const counts = new Map<MonitorStatus, number>();
  for (const monitor of monitors) {
    counts.set(monitor.status, (counts.get(monitor.status) ?? 0) + 1);
  }

  const segments: Array<{
    key: string;
    label: ReactNode;
    value: number;
    pressed: boolean;
    onClick: () => void;
  }> = [
    {
      key: "total",
      label: "Total",
      value: monitors.length,
      pressed: false,
      onClick: onClearStatus,
    },
    ...COUNT_ORDER.map((tone) => ({
      key: tone,
      label: <StatusIndicator tone={tone}>{statusLabel(tone)}</StatusIndicator>,
      value: counts.get(tone) ?? 0,
      pressed: status === tone,
      onClick: () => onStatus(tone),
    })),
  ];

  return (
    <div className="-mx-1 overflow-x-auto px-1 py-1">
      <div
        role="group"
        aria-label="Monitor status"
        className="grid min-w-[36rem] grid-cols-5 rounded-lg border border-dashed border-border bg-surface"
      >
        {segments.map((segment, index) => (
          <StatusSegment
            key={segment.key}
            index={index}
            last={segments.length - 1}
            label={segment.label}
            value={segment.value}
            pressed={segment.pressed}
            toggle={segment.key !== "total"}
            onClick={segment.onClick}
          />
        ))}
      </div>
    </div>
  );
}

function segmentBleed(index: number, last: number): string {
  if (index === 0 && last === 0) return "inset-x-1.5";
  if (index === 0) return "left-1.5 -right-2.5";
  if (index === last) return "-left-2.5 right-1.5";
  return "-inset-x-2.5";
}

function StatusSegment({
  index,
  last,
  label,
  value,
  pressed,
  toggle,
  onClick,
}: {
  index: number;
  last: number;
  label: ReactNode;
  value: number;
  pressed: boolean;
  toggle: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={toggle ? pressed : undefined}
      className={cx(
        "group relative flex min-h-16 w-full cursor-pointer flex-col items-start justify-center gap-1 px-3 py-3 text-left sm:px-4",
        "hover:z-10 focus-visible:z-20",
        pressed && "z-10",
        index > 0 && "border-l border-solid border-border/70",
      )}
      onClick={onClick}
    >
      <span
        aria-hidden="true"
        className={cx(
          "pointer-events-none absolute top-1.5 bottom-1.5 rounded-md motion-reduce:transition-none",
          "transition-colors duration-150",
          segmentBleed(index, last),
          pressed ? "bg-surface-muted" : "bg-transparent group-hover:bg-surface-muted",
        )}
      />
      <span className="relative text-xs font-medium tracking-wide text-text-muted uppercase">{label}</span>
      <span className="relative text-xl font-semibold text-text tabular-nums">{value}</span>
    </button>
  );
}

function FilterChips({
  status,
  schedule,
  channelLabel,
  tag,
  onRemoveStatus,
  onRemoveSchedule,
  onRemoveChannel,
  onRemoveTag,
}: {
  status: "" | MonitorStatus;
  schedule: "" | ScheduleFilter;
  channelLabel: string;
  tag: string;
  onRemoveStatus: () => void;
  onRemoveSchedule: () => void;
  onRemoveChannel: () => void;
  onRemoveTag: () => void;
}) {
  if (!status && !schedule && !channelLabel && !tag) return null;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      {status ? (
        <FilterChip label={statusLabel(status)} removeLabel="Remove status filter" onRemove={onRemoveStatus} />
      ) : null}
      {schedule ? (
        <FilterChip
          label={scheduleFilterLabel(schedule)}
          removeLabel="Remove schedule filter"
          onRemove={onRemoveSchedule}
        />
      ) : null}
      {channelLabel ? (
        <FilterChip label={channelLabel} removeLabel="Remove channel filter" onRemove={onRemoveChannel} />
      ) : null}
      {tag ? <FilterChip label={tag} removeLabel="Remove tag filter" onRemove={onRemoveTag} /> : null}
    </div>
  );
}

function FilterChip({
  label,
  removeLabel,
  onRemove,
}: {
  label: string;
  removeLabel: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex h-8 max-w-full items-center gap-1 rounded-md border border-dashed border-border bg-surface-muted py-0.5 pr-1 pl-2.5 text-sm text-text">
      <span className="truncate">{label}</span>
      <button
        type="button"
        aria-label={removeLabel}
        className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-text-muted transition-colors duration-150 hover:text-text"
        onClick={onRemove}
      >
        <X aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
      </button>
    </span>
  );
}

function MonitorFilterMenu({
  status,
  schedule,
  channelId,
  channels,
  tag,
  tags,
  onStatus,
  onSchedule,
  onChannel,
  onTag,
}: {
  status: "" | MonitorStatus;
  schedule: "" | ScheduleFilter;
  channelId: string;
  channels: Channel[];
  tag: string;
  tags: readonly string[];
  onStatus: (value: "" | MonitorStatus) => void;
  onSchedule: (value: "" | ScheduleFilter) => void;
  onChannel: (value: string) => void;
  onTag: (value: string) => void;
}) {
  const statusId = useId();
  const scheduleId = useId();
  const channelFieldId = useId();
  const tagFieldId = useId();
  const channelOptions = [
    { value: "", label: "Any channel" },
    ...channels.map((channel) => ({ value: channel.id, label: channel.name })),
  ];
  if (channelId && !channels.some((channel) => channel.id === channelId)) {
    channelOptions.push({ value: channelId, label: "Unknown channel" });
  }
  const tagOptions = [
    { value: "", label: "Any tag" },
    ...tags.map((item) => ({ value: item, label: item })),
  ];
  if (tag && !tags.includes(tag)) {
    tagOptions.push({ value: tag, label: tag });
  }

  return (
    <Menu
      label="Filter monitors"
      popup="dialog"
      fitViewport
      className="shrink-0"
      triggerClassName="border border-border bg-surface px-2.5"
      panelClassName="right-0 w-72 max-w-[calc(100vw-2rem)] p-3"
      trigger={(open) => (
        <>
          <ChevronDown
            aria-hidden="true"
            className={cx(
              "size-4 shrink-0 text-text-muted motion-safe:transition-transform motion-safe:duration-150",
              open && "rotate-180",
            )}
            strokeWidth={1.75}
          />
          <ListFilter aria-hidden="true" className="size-4 shrink-0 text-text-muted" strokeWidth={1.75} />
          <span className="text-sm font-medium">Filter</span>
        </>
      )}
    >
      <div className="flex flex-col gap-4">
        <SelectField
          id={statusId}
          label="Status"
          name="status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => onStatus(readStatus(value))}
        />
        <SelectField
          id={scheduleId}
          label="Schedule"
          name="schedule"
          value={schedule}
          options={SCHEDULE_OPTIONS}
          onChange={(value) => onSchedule(readSchedule(value))}
        />
        <SelectField
          id={channelFieldId}
          label="Channel"
          name="channel"
          value={channelId}
          options={channelOptions}
          onChange={onChannel}
        />
        <SelectField
          id={tagFieldId}
          label="Tag"
          name="tag"
          value={tag}
          options={tagOptions}
          onChange={onTag}
        />
      </div>
    </Menu>
  );
}

function MonitorTable({
  monitors,
  channels,
  groups,
}: {
  monitors: Monitor[];
  channels: Channel[];
  groups: ChannelGroup[];
}) {
  return (
    <TooltipProvider delayDuration={300}>
      <DataTable label="Monitors">
        <DataTableHeader>
          <tr>
            <DataTableHead>Name</DataTableHead>
            <DataTableHead>Status</DataTableHead>
            <DataTableHead>Channel</DataTableHead>
            <DataTableHead>Schedule</DataTableHead>
            <DataTableHead>Last ping</DataTableHead>
            <DataTableHead className="w-8">
              <span className="sr-only">Open</span>
            </DataTableHead>
          </tr>
        </DataTableHeader>
        <DataTableBody>
          {monitors.map((monitor) => (
            <MonitorRow key={monitor.id} monitor={monitor} channels={channels} groups={groups} />
          ))}
        </DataTableBody>
      </DataTable>
    </TooltipProvider>
  );
}

function MonitorRow({
  monitor,
  channels,
  groups,
}: {
  monitor: Monitor;
  channels: Channel[];
  groups: ChannelGroup[];
}) {
  const label = runningStatusLabel(monitor.status, monitor.running);
  const href = `/monitors/${monitor.id}`;
  const selected = channelsForMonitor(monitor, channels, groups);

  return (
    <DataTableRow>
      <DataTableCell className="min-w-40">
        <DataTableLink href={href} label={`${monitor.name}, ${label}`} />
        <span className="block text-sm font-medium break-words text-text">{monitor.name}</span>
        {monitor.tags.length > 0 ? (
          <span className="mt-2 flex flex-wrap gap-1">
            {monitor.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </span>
        ) : null}
      </DataTableCell>
      <DataTableCell>
        <StatusIndicator tone={monitor.status}>{label}</StatusIndicator>
      </DataTableCell>
      <DataTableCell className="relative z-20">
        <ChannelCell channels={selected} />
      </DataTableCell>
      <DataTableCell className="relative z-20 text-sm text-text-muted">
        <ScheduleCell monitor={monitor} />
      </DataTableCell>
      <DataTableCell className="text-sm text-text-muted">
        {monitor.last_ping_at ? (
          <Timestamp value={monitor.last_ping_at} />
        ) : (
          <span className="text-text-subtle" aria-label="No last ping">
            —
          </span>
        )}
      </DataTableCell>
      <DataTableCell className="w-8 pr-3 text-right">
        <RowChevron />
      </DataTableCell>
    </DataTableRow>
  );
}

function ChannelCell({ channels }: { channels: Channel[] }) {
  if (channels.length === 0) {
    return (
      <span className="text-text-subtle" aria-label="No channels">
        —
      </span>
    );
  }

  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {channels.map((channel) => (
        <Tooltip key={channel.id}>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="inline-flex" aria-label={channel.name}>
              <ChannelMark type={channel.type} active={channel.enabled} className="size-5" />
            </span>
          </TooltipTrigger>
          <TooltipContent className="bg-text text-surface">{channel.name}</TooltipContent>
        </Tooltip>
      ))}
    </span>
  );
}

function ScheduleCell({ monitor }: { monitor: Monitor }) {
  if (monitor.schedule.type === "interval") {
    return <span>{intervalInWords(monitor.schedule.every, monitor.schedule.unit)}</span>;
  }

  const explanation = cronPlainEnglish(monitor.schedule.expression, monitor.schedule.timezone);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="cursor-help font-mono text-[13px] text-text">
          {monitor.schedule.expression}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs bg-text text-surface">{explanation}</TooltipContent>
    </Tooltip>
  );
}
