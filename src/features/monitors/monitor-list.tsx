"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterField } from "@/components/ui/field";
import { controlClass } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Page, PageHeader } from "@/components/ui/page";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Timestamp } from "@/components/ui/timestamp";
import { useClientResource } from "@/lib/use-client-resource";
import { listMonitors } from "@/features/monitors/api";
import { CreateMonitorForm } from "@/features/monitors/create-monitor-form";
import { runningStatusLabel, scheduleInWords, statusLabel } from "@/features/monitors/format";
import { groupMonitors, projectLabel, type MonitorSection } from "@/features/monitors/group";
import type { Monitor, MonitorStatus } from "@/features/monitors/types";
import { listProjects } from "@/features/projects/api";
import type { Project } from "@/features/projects/types";

type MonitorPageData = {
  monitors: Monitor[];
  projects: Project[];
};

const COUNT_ORDER: MonitorStatus[] = ["up", "down", "new", "paused"];
const STATUS_FILTERS: Array<{ value: "" | MonitorStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "up", label: "Up" },
  { value: "down", label: "Down" },
  { value: "new", label: "New" },
  { value: "paused", label: "Paused" },
];

const headClass = "h-9 px-4 text-xs font-medium tracking-wide text-text-muted uppercase";
const cellClass = "px-4 py-3 whitespace-normal";

async function loadMonitorPage(signal: AbortSignal): Promise<MonitorPageData> {
  const [monitors, projects] = await Promise.all([listMonitors(signal), listProjects(signal)]);
  return { monitors, projects };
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
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"" | MonitorStatus>("");
  const needle = query.trim().toLowerCase();
  const filtered = monitors.filter((monitor) => {
    if (status && monitor.status !== status) return false;
    if (needle.length === 0) return true;
    return (
      monitor.name.toLowerCase().includes(needle) ||
      monitor.tags.some((tag) => tag.toLowerCase().includes(needle))
    );
  });
  const sections = groupMonitors(filtered, projects);

  return (
    <div className="flex min-w-0 flex-col gap-6">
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
          <MonitorOverview monitors={monitors} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <FilterField
              id={searchId}
              label="Search"
              value={query}
              placeholder="Name or tag"
              onChange={setQuery}
            />
            <div className="flex w-full max-w-xs flex-col gap-1.5">
              <Label htmlFor={statusId} className="text-xs font-medium tracking-wide text-text-muted uppercase">
                Status
              </Label>
              <select
                id={statusId}
                value={status}
                className={controlClass}
                onChange={(event) => setStatus(event.target.value as "" | MonitorStatus)}
              >
                {STATUS_FILTERS.map((option) => (
                  <option key={option.label} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {filtered.length === 0 ? (
            <p className="text-sm text-text">No monitors match this search.</p>
          ) : (
            <MonitorTable sections={sections} projects={projects} />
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

function MonitorOverview({ monitors }: { monitors: Monitor[] }) {
  const counts = new Map<MonitorStatus, number>();
  for (const monitor of monitors) {
    counts.set(monitor.status, (counts.get(monitor.status) ?? 0) + 1);
  }

  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-4">
      <Count label="Total" value={monitors.length} />
      {COUNT_ORDER.map((status) => {
        const value = counts.get(status) ?? 0;
        if (value === 0) return null;
        return <Count key={status} label={statusLabel(status)} value={value} tone={status} />;
      })}
    </dl>
  );
}

function Count({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: MonitorStatus;
}) {
  return (
    <div className="min-w-16">
      <dt className="text-xs font-medium tracking-wide text-text-muted uppercase">
        {tone ? <StatusIndicator tone={tone}>{label}</StatusIndicator> : label}
      </dt>
      <dd className="mt-1 text-page font-semibold text-text tabular-nums">{value}</dd>
    </div>
  );
}

function MonitorTable({ sections, projects }: { sections: MonitorSection[]; projects: Project[] }) {
  const showGroups = sections.length > 1 || (sections[0] && sections[0].id !== "ungrouped");

  return (
    <div className="min-w-0 overflow-x-auto rounded-lg border border-border bg-surface">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={headClass}>Status</TableHead>
            <TableHead className={headClass}>Name</TableHead>
            <TableHead className={headClass}>Interval</TableHead>
            <TableHead className={headClass}>Last ping</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sections.map((section) => (
            <MonitorGroupRows
              key={section.id}
              section={section}
              projects={projects}
              showGroup={showGroups}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function MonitorGroupRows({
  section,
  projects,
  showGroup,
}: {
  section: MonitorSection;
  projects: Project[];
  showGroup: boolean;
}) {
  return (
    <>
      {showGroup ? (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={4} className="bg-surface-muted px-4 py-2">
            <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">{section.title}</h2>
          </TableCell>
        </TableRow>
      ) : null}
      {section.monitors.map((monitor) => (
        <MonitorRow key={monitor.id} monitor={monitor} projects={projects} grouped={showGroup} />
      ))}
    </>
  );
}

function MonitorRow({
  monitor,
  projects,
  grouped,
}: {
  monitor: Monitor;
  projects: Project[];
  grouped: boolean;
}) {
  const projectName = grouped ? null : projectLabel(projects, monitor.project_id);
  const label = runningStatusLabel(monitor.status, monitor.running);

  return (
    <TableRow className="relative">
      <TableCell className={cellClass}>
        <Link
          href={`/monitors/${monitor.id}`}
          className="absolute inset-0 z-10"
          aria-label={`${monitor.name}, ${label}`}
        />
        <StatusIndicator tone={monitor.status}>{label}</StatusIndicator>
      </TableCell>
      <TableCell className={cellClass}>
        <span className="block text-sm font-medium break-words text-text">{monitor.name}</span>
        {projectName && projectName !== "No project" ? (
          <span className="mt-1 block text-xs text-text-subtle">{projectName}</span>
        ) : null}
        {monitor.tags.length > 0 ? (
          <span className="mt-2 flex flex-wrap gap-1">
            {monitor.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </span>
        ) : null}
      </TableCell>
      <TableCell className={`${cellClass} text-sm text-text-muted`}>
        {scheduleInWords(monitor.schedule)}
      </TableCell>
      <TableCell className={`${cellClass} text-sm text-text-muted`}>
        {monitor.last_ping_at ? <Timestamp value={monitor.last_ping_at} /> : "No pings yet"}
      </TableCell>
    </TableRow>
  );
}
