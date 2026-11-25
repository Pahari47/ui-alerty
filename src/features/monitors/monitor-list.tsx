"use client";

import { useId, useLayoutEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ListFilter, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BlipEmpty } from "@/components/ui/blip-empty";
import { Button } from "@/components/ui/button";
import { RippleButton } from "@/components/ui/ripple-button";
import { cx } from "@/components/ui/cx";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableGroup,
  DataTableHead,
  DataTableHeader,
  DataTableLink,
  DataTableRow,
  RowChevron,
} from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu } from "@/components/ui/menu";
import { Page, PageHeader } from "@/components/ui/page";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { Toolbar } from "@/components/ui/toolbar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useClientResource } from "@/lib/use-client-resource";
import { ChannelMark } from "@/features/channels/channel-icons";
import type { ChannelType } from "@/features/channels/types";
import { listMonitors } from "@/features/monitors/api";
import { CreateMonitorForm } from "@/features/monitors/create-monitor-form";
import { cronPlainEnglish, intervalInWords, runningStatusLabel, statusLabel } from "@/features/monitors/format";
import { groupMonitors } from "@/features/monitors/group";
import type { AlertChannel, Monitor, MonitorStatus } from "@/features/monitors/types";

type ScheduleFilter = "interval" | "cron";

const COUNT_ORDER: MonitorStatus[] = ["up", "down", "new", "paused"];

const STATUS_OPTIONS: Array<{ value: MonitorStatus; label: string; tone: MonitorStatus }> = [
  { value: "up", label: "Up", tone: "up" },
  { value: "down", label: "Down", tone: "down" },
  { value: "new", label: "New", tone: "new" },
  { value: "paused", label: "Paused", tone: "paused" },
];

const SCHEDULE_OPTIONS: Array<{ value: ScheduleFilter; label: string }> = [
  { value: "interval", label: "Interval" },
  { value: "cron", label: "Cron" },
];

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

function projectChoices(monitors: readonly Monitor[]): Array<{ id: string; name: string }> {
  const byId = new Map<string, string | null>();
  for (const monitor of monitors) {
    if (monitor.project_id === null) continue;
    const known = byId.get(monitor.project_id);
    if (known === undefined || (known === null && monitor.project_name !== null)) {
      byId.set(monitor.project_id, monitor.project_name);
    }
  }
  return [...byId.entries()]
    .map(([id, name]) => ({ id, name: name ?? id }))
    .sort((left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id));
}

function channelChoices(monitors: readonly Monitor[]): AlertChannel[] {
  const byId = new Map<string, AlertChannel>();
  for (const monitor of monitors) {
    for (const channel of monitor.alert_channels) {
      if (!byId.has(channel.id)) byId.set(channel.id, channel);
    }
  }
  return [...byId.values()].sort(
    (left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id),
  );
}

export function MonitorList() {
  const { state, retry } = useClientResource("monitors", listMonitors);
  const [createOpen, setCreateOpen] = useState(false);
  const ready = state.status === "ready";

  // The list stays mounted across navigations, so close the dialog when it hides.
  useLayoutEffect(() => {
    return () => {
      setCreateOpen(false);
    };
  }, []);
  const hasMonitors = state.status === "ready" && state.data.length > 0;

  return (
    <Page>
      <PageHeader
        title="Monitors"
        description="Heartbeats Alerty is watching. A missed ping marks the monitor down."
        actions={
          hasMonitors ? (
            <RippleButton type="button" className="rounded-none" onClick={() => setCreateOpen(true)}>
              <span className="inline-flex items-center gap-2">
                <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
                Create monitor
              </span>
            </RippleButton>
          ) : null
        }
      />
      {state.status === "loading" ? <LoadingSkeleton label="Loading monitors" /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {ready ? (
        <MonitorListReady
          monitors={state.data}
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
  createOpen,
  onCreateOpen,
  onCreateClose,
}: {
  monitors: Monitor[];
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
  const projects = projectChoices(monitors);
  const channels = channelChoices(monitors);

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
    if (channelId && !monitor.alert_channels.some((channel) => channel.id === channelId)) return false;
    if (tag && !monitor.tags.includes(tag)) return false;
    if (needle.length === 0) return true;
    return (
      monitor.name.toLowerCase().includes(needle) ||
      monitor.tags.some((item) => item.toLowerCase().includes(needle))
    );
  });
  const filtersActive =
    status !== "" ||
    schedule !== "" ||
    channelId !== "" ||
    tag !== "" ||
    needle.length > 0 ||
    projectId !== null;
  const projectName = projectId ? projects.find((project) => project.id === projectId)?.name : undefined;
  const channelChipLabel = selectedChannel?.name ?? (channelId ? "Unknown channel" : "");

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {monitors.length === 0 ? (
        <BlipEmpty
          title="Flatline. Add a monitor and give me a pulse."
          cta={{ label: "Add monitor", onClick: onCreateOpen }}
          mood="flatlined"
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
            <MonitorTable monitors={filtered} />
          )}
        </>
      )}
      <Dialog
        open={createOpen}
        title="Create a monitor"
        onClose={onCreateClose}
        initialFocus="field"
      >
        {createOpen ? <CreateMonitorForm /> : null}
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
        className="grid min-w-[36rem] grid-cols-5 overflow-hidden rounded-lg border border-dashed border-border bg-surface"
      >
        {segments.map((segment, index) => (
          <StatusSegment
            key={segment.key}
            index={index}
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

function StatusSegment({
  index,
  label,
  value,
  pressed,
  toggle,
  onClick,
}: {
  index: number;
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
        "focus-visible:z-20",
        index > 0 && "border-l border-solid border-border/70",
      )}
      onClick={onClick}
    >
      <span
        aria-hidden="true"
        className={cx(
          "pointer-events-none absolute inset-1.5 rounded-md motion-reduce:transition-none",
          "transition-colors duration-150",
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
  channels: AlertChannel[];
  tag: string;
  tags: readonly string[];
  onStatus: (value: "" | MonitorStatus) => void;
  onSchedule: (value: "" | ScheduleFilter) => void;
  onChannel: (value: string) => void;
  onTag: (value: string) => void;
}) {
  const channelOptions: {
    value: string;
    label: string;
    channelType?: ChannelType;
    channelEnabled?: boolean;
  }[] = channels.map((channel) => ({
    value: channel.id,
    label: channel.name,
    channelType: channel.type,
    channelEnabled: channel.enabled,
  }));
  if (channelId && !channels.some((channel) => channel.id === channelId)) {
    channelOptions.push({ value: channelId, label: "Unknown channel" });
  }
  const tagOptions = tags.map((item) => ({ value: item, label: item }));
  if (tag && !tags.includes(tag)) {
    tagOptions.push({ value: tag, label: tag });
  }

  return (
    <Menu
      label="Filter monitors"
      popup="dialog"
      className="shrink-0"
      triggerClassName="border border-border bg-surface px-2.5"
      panelClassName="right-0 !min-w-0 w-max overflow-visible p-0.5"
      trigger={() => (
        <>
          <ListFilter aria-hidden="true" className="size-4 shrink-0 text-text-muted" strokeWidth={1.75} />
          <span className="text-sm font-medium">Filter</span>
        </>
      )}
    >
      <div className="flex flex-col">
        <FilterBranch
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => onStatus(readStatus(value))}
        />
        <FilterBranch
          label="Schedule"
          value={schedule}
          options={SCHEDULE_OPTIONS}
          onChange={(value) => onSchedule(readSchedule(value))}
        />
        <FilterBranch label="Channel" value={channelId} options={channelOptions} onChange={onChannel} />
        <FilterBranch label="Tag" value={tag} options={tagOptions} onChange={onTag} />
      </div>
    </Menu>
  );
}

function optionIcon(
  option: { tone?: MonitorStatus; channelType?: ChannelType; channelEnabled?: boolean },
  options: ReadonlyArray<{ tone?: MonitorStatus; channelType?: ChannelType; channelEnabled?: boolean }>,
): ReactNode {
  if (options.some((item) => item.tone !== undefined)) {
    return option.tone ? (
      <StatusIndicator tone={option.tone}>{null}</StatusIndicator>
    ) : (
      <span className="size-3.5 shrink-0" />
    );
  }
  if (options.some((item) => item.channelType !== undefined)) {
    return option.channelType ? (
      <ChannelMark type={option.channelType} active={option.channelEnabled === true} className="size-4" />
    ) : (
      <span className="size-4 shrink-0" />
    );
  }
  return null;
}

function FilterBranch({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: ReadonlyArray<{
    value: string;
    label: string;
    tone?: MonitorStatus;
    channelType?: ChannelType;
    channelEnabled?: boolean;
  }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="group/filter relative">
      <div className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-sm font-medium text-text group-hover/filter:bg-surface-muted group-focus-within/filter:bg-surface-muted">
        <ChevronLeft aria-hidden="true" className="size-4 shrink-0 text-text-muted" strokeWidth={1.75} />
        {label}
      </div>
      {options.length > 0 ? (
        <div className="invisible absolute top-0 right-full z-10 pr-1 opacity-0 group-hover/filter:visible group-hover/filter:opacity-100 group-focus-within/filter:visible group-focus-within/filter:opacity-100">
          <div
            role="listbox"
            aria-label={label}
            className="max-h-64 w-max overflow-y-auto rounded-lg border border-border bg-surface py-0.5 shadow-md"
          >
            {options.map((option) => {
              const selected = option.value === value;
              const icon = optionIcon(option, options);
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={cx(
                    "flex h-7 w-full cursor-pointer items-center whitespace-nowrap px-2 text-left text-sm",
                    selected ? "font-medium text-text" : "text-text-muted hover:text-text",
                  )}
                  onClick={() => onChange(selected ? "" : option.value)}
                >
                  {icon ? (
                    <span className="inline-flex items-center gap-2">
                      {icon}
                      {option.label}
                    </span>
                  ) : (
                    option.label
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MonitorTable({ monitors }: { monitors: Monitor[] }) {
  const sections = groupMonitors(monitors);
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());

  function toggle(id: string) {
    setClosed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <TooltipProvider delayDuration={300}>
      <DataTable label="Monitors">
        <DataTableHeader>
          <tr>
            <DataTableHead className="!px-2">Name</DataTableHead>
            <DataTableHead className="!px-2">URL</DataTableHead>
            <DataTableHead className="!px-2">Channel</DataTableHead>
            <DataTableHead className="!px-2">Schedule</DataTableHead>
            <DataTableHead className="!px-2">Last ping</DataTableHead>
            <DataTableHead className="!w-8 !px-2">
              <span className="sr-only">Open</span>
            </DataTableHead>
          </tr>
        </DataTableHeader>
        <DataTableBody>
          {sections.map((section) => {
            const open = !closed.has(section.id);
            return (
              <MonitorSection
                key={section.id}
                title={section.title}
                monitors={section.monitors}
                open={open}
                onToggle={() => toggle(section.id)}
              />
            );
          })}
        </DataTableBody>
      </DataTable>
    </TooltipProvider>
  );
}

function MonitorSection({
  title,
  monitors,
  open,
  onToggle,
}: {
  title: string;
  monitors: Monitor[];
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <DataTableGroup title={title} count={monitors.length} open={open} onToggle={onToggle} colSpan={6} />
      {open
        ? monitors.map((monitor) => <MonitorRow key={monitor.id} monitor={monitor} />)
        : null}
    </>
  );
}

function MonitorRow({ monitor }: { monitor: Monitor }) {
  const label = runningStatusLabel(monitor.status, monitor.running);
  const href = `/monitors/${monitor.ping_token}`;

  return (
    <DataTableRow>
      <DataTableCell className="!px-2">
        <DataTableLink href={href} label={`${monitor.name}, ${label}`} />
        <span className="flex min-w-0 items-center gap-2">
          <StatusIndicator tone={monitor.status}>
            <span className="sr-only">{label}</span>
          </StatusIndicator>
          <span className="min-w-0 text-sm font-medium break-words text-text">{monitor.name}</span>
        </span>
        {monitor.tags.length > 0 ? (
          <span className="mt-2 flex flex-wrap gap-1 pl-6">
            {monitor.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </span>
        ) : null}
      </DataTableCell>
      <DataTableCell className="!px-2 whitespace-nowrap font-mono text-[13px] text-text-muted">
        {monitor.ping_url}
      </DataTableCell>
      <DataTableCell className="relative z-20 !px-2 whitespace-nowrap">
        <ChannelCell channels={monitor.alert_channels} />
      </DataTableCell>
      <DataTableCell className="relative z-20 !px-2 text-sm whitespace-nowrap text-text-muted">
        <ScheduleCell monitor={monitor} />
      </DataTableCell>
      <DataTableCell className="!px-2 text-sm whitespace-nowrap text-text-muted">
        {monitor.last_ping_at ? (
          <Timestamp value={monitor.last_ping_at} />
        ) : (
          <span className="text-text-subtle" aria-label="No last ping">
            —
          </span>
        )}
      </DataTableCell>
      <DataTableCell className="!w-8 !px-2 text-right">
        <RowChevron />
      </DataTableCell>
    </DataTableRow>
  );
}

function ChannelCell({ channels }: { channels: AlertChannel[] }) {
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
