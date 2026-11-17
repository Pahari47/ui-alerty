"use client";

import { useId, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { fieldLabelClass } from "@/components/ui/form-field";
import { Label } from "@/components/ui/label";
import { Page, PageHeader } from "@/components/ui/page";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatBlock } from "@/components/ui/stat-block";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { Toolbar } from "@/components/ui/toolbar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useClientResource } from "@/lib/use-client-resource";
import { listMonitors } from "@/features/monitors/api";
import { CreateMonitorForm } from "@/features/monitors/create-monitor-form";
import { cronPlainEnglish, intervalInWords, runningStatusLabel, statusLabel } from "@/features/monitors/format";
import { groupMonitors, type MonitorSection } from "@/features/monitors/group";
import type { Monitor, MonitorStatus } from "@/features/monitors/types";
import { listProjects } from "@/features/projects/api";
import type { Project } from "@/features/projects/types";

type MonitorPageData = {
  monitors: Monitor[];
  projects: Project[];
};

const COUNT_ORDER: MonitorStatus[] = ["up", "down", "new", "paused"];
const STATUS_FILTERS: Array<{ value: "all" | MonitorStatus; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "up", label: "Up" },
  { value: "down", label: "Down" },
  { value: "new", label: "New" },
  { value: "paused", label: "Paused" },
];

const FILTERABLE: MonitorStatus[] = ["down", "new"];

async function loadMonitorPage(signal: AbortSignal): Promise<MonitorPageData> {
  const [monitors, projects] = await Promise.all([listMonitors(signal), listProjects(signal)]);
  return { monitors, projects };
}

function readStatus(value: string | null): "" | MonitorStatus {
  if (value === "up" || value === "down" || value === "new" || value === "paused") return value;
  return "";
}

export function MonitorList() {
  const { state, retry } = useClientResource(loadMonitorPage);
  const [createOpen, setCreateOpen] = useState(false);
  const ready = state.status === "ready";

  return (
    <Page>
      <PageHeader
        title="Monitors"
        description="Heartbeats Alertify is watching. A missed ping marks the monitor down."
        actions={
          ready ? (
            <Button type="button" onClick={() => setCreateOpen(true)}>
              Create monitor
            </Button>
          ) : null
        }
      />
      {state.status === "loading" ? <LoadingSkeleton label="Loading monitors" /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {ready ? (
        <MonitorListReady
          monitors={state.data.monitors}
          projects={state.data.projects}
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
  createOpen,
  onCreateOpen,
  onCreateClose,
}: {
  monitors: Monitor[];
  projects: Project[];
  createOpen: boolean;
  onCreateOpen: () => void;
  onCreateClose: () => void;
}) {
  const searchId = useId();
  const statusId = useId();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const status = readStatus(searchParams.get("status"));
  const projectId = searchParams.get("project");
  const query = searchParams.get("q") ?? "";
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());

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
    writeQuery({ status: null, q: null, project: null });
  }

  const scoped = projectId ? monitors.filter((monitor) => monitor.project_id === projectId) : monitors;
  const needle = query.trim().toLowerCase();
  const filtered = scoped.filter((monitor) => {
    if (status && monitor.status !== status) return false;
    if (needle.length === 0) return true;
    return (
      monitor.name.toLowerCase().includes(needle) ||
      monitor.tags.some((tag) => tag.toLowerCase().includes(needle))
    );
  });
  const sections = groupMonitors(filtered, projects);
  const filtersActive = status !== "" || needle.length > 0 || projectId !== null;
  const projectName = projectId ? projects.find((project) => project.id === projectId)?.name : undefined;

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {monitors.length === 0 ? (
        <EmptyState
          title="No monitors yet"
          description="Create a monitor, then paste its ping command into the job you want watched."
          action={
            <Button type="button" onClick={onCreateOpen}>
              Create monitor
            </Button>
          }
        />
      ) : (
        <>
          <MonitorOverview
            monitors={scoped}
            status={status}
            onStatus={(next) => writeQuery({ status: status === next ? null : next })}
          />
          <Toolbar
            searchId={searchId}
            search={query}
            searchPlaceholder="Name or tag"
            onSearch={(value) => writeQuery({ q: value })}
            onClear={filtersActive ? clearFilters : undefined}
          >
            <div className="flex w-full max-w-xs flex-col gap-1.5">
              <Label htmlFor={statusId} className={fieldLabelClass}>
                Status
              </Label>
              <Select
                value={status === "" ? "all" : status}
                onValueChange={(value) => writeQuery({ status: value === "all" ? null : value })}
              >
                <SelectTrigger id={statusId} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_FILTERS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
            <MonitorTable
              sections={sections}
              collapsed={collapsed}
              onToggle={(id) => {
                setCollapsed((current) => {
                  const next = new Set(current);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  return next;
                });
              }}
            />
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

function MonitorOverview({
  monitors,
  status,
  onStatus,
}: {
  monitors: Monitor[];
  status: "" | MonitorStatus;
  onStatus: (status: MonitorStatus) => void;
}) {
  const counts = new Map<MonitorStatus, number>();
  for (const monitor of monitors) {
    counts.set(monitor.status, (counts.get(monitor.status) ?? 0) + 1);
  }

  return (
    <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
      <StatBlock label="Total" value={monitors.length} />
      {COUNT_ORDER.map((item) => {
        const value = counts.get(item) ?? 0;
        const clickable = FILTERABLE.includes(item);
        return (
          <StatBlock
            key={item}
            label={<StatusIndicator tone={item}>{statusLabel(item)}</StatusIndicator>}
            value={value}
            pressed={clickable && status === item}
            onClick={clickable ? () => onStatus(item) : undefined}
          />
        );
      })}
    </div>
  );
}

function MonitorTable({
  sections,
  collapsed,
  onToggle,
}: {
  sections: MonitorSection[];
  collapsed: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  const showGroups = sections.length > 1 || (sections[0] !== undefined && sections[0].id !== "ungrouped");

  return (
    <TooltipProvider delayDuration={300}>
      <DataTable label="Monitors">
        <DataTableHeader>
          <tr>
            <DataTableHead>Status</DataTableHead>
            <DataTableHead>Name</DataTableHead>
            <DataTableHead>Schedule</DataTableHead>
            <DataTableHead>Last ping</DataTableHead>
            <DataTableHead className="w-8">
              <span className="sr-only">Open</span>
            </DataTableHead>
          </tr>
        </DataTableHeader>
        <DataTableBody>
          {sections.map((section) => {
            const open = !collapsed.has(section.id);
            return (
              <MonitorGroupRows
                key={section.id}
                section={section}
                showGroup={showGroups}
                open={open}
                onToggle={() => onToggle(section.id)}
              />
            );
          })}
        </DataTableBody>
      </DataTable>
    </TooltipProvider>
  );
}

function MonitorGroupRows({
  section,
  showGroup,
  open,
  onToggle,
}: {
  section: MonitorSection;
  showGroup: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      {showGroup ? (
        <DataTableGroup
          title={section.title}
          count={section.monitors.length}
          open={open}
          onToggle={onToggle}
          colSpan={5}
        />
      ) : null}
      {open
        ? section.monitors.map((monitor) => <MonitorRow key={monitor.id} monitor={monitor} />)
        : null}
    </>
  );
}

function MonitorRow({ monitor }: { monitor: Monitor }) {
  const label = runningStatusLabel(monitor.status, monitor.running);
  const href = `/monitors/${monitor.id}`;

  return (
    <DataTableRow>
      <DataTableCell>
        <DataTableLink href={href} label={`${monitor.name}, ${label}`} />
        <StatusIndicator tone={monitor.status}>{label}</StatusIndicator>
      </DataTableCell>
      <DataTableCell>
        <span className="block text-sm font-medium break-words text-text">{monitor.name}</span>
        {monitor.tags.length > 0 ? (
          <span className="mt-2 flex flex-wrap gap-1">
            {monitor.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </span>
        ) : null}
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
