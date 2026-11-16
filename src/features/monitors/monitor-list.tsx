"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterField } from "@/components/ui/field";
import { Page, PageHeader } from "@/components/ui/page";
import { statusDotClass, StatusIndicator } from "@/components/ui/status-indicator";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { cx } from "@/components/ui/cx";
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
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const filtered =
    needle.length === 0
      ? monitors
      : monitors.filter(
          (monitor) =>
            monitor.name.toLowerCase().includes(needle) ||
            monitor.tags.some((tag) => tag.toLowerCase().includes(needle)),
        );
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
          <FilterField
            id={searchId}
            label="Search"
            value={query}
            placeholder="Name or tag"
            onChange={setQuery}
          />
          {filtered.length === 0 ? (
            <p className="text-sm text-ink">No monitors match &ldquo;{query.trim()}&rdquo;.</p>
          ) : (
            <div className="flex flex-col gap-8">
              {sections.map((section) => (
                <MonitorGroup key={section.id} section={section} projects={projects} />
              ))}
            </div>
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
    <dl className="flex flex-wrap gap-x-8 gap-y-4 rounded-lg border border-line bg-card px-4 py-3">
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
      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
        {tone ? (
          <span aria-hidden="true" className={cx("size-1.5 rounded-full", statusDotClass[tone])} />
        ) : null}
        {label}
      </dt>
      <dd className="mt-1 text-lg font-semibold tracking-tight text-ink tabular-nums">{value}</dd>
    </div>
  );
}

function MonitorGroup({ section, projects }: { section: MonitorSection; projects: Project[] }) {
  const headingId = `monitor-group-${section.id}`;

  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <h2 id={headingId} className="text-sm font-semibold text-ink">
        {section.title}
      </h2>
      <ul className="mt-2 flex flex-col gap-2">
        {section.monitors.map((monitor) => (
          <li key={monitor.id}>
            <MonitorRow monitor={monitor} projects={projects} grouped={section.id !== "ungrouped"} />
          </li>
        ))}
      </ul>
    </section>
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
  const projectName = grouped ? projectLabel(projects, monitor.project_id) : null;

  return (
    <Link
      href={`/monitors/${monitor.id}`}
      className="block rounded-lg border border-line bg-card px-4 py-3 transition-colors duration-150 hover:border-ink/25 hover:bg-ink/[0.02]"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0 text-sm font-semibold break-words text-ink">{monitor.name}</span>
        <StatusIndicator tone={monitor.status}>
          {runningStatusLabel(monitor.status, monitor.running)}
        </StatusIndicator>
      </span>
      <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs leading-5 text-muted">
        <span>{scheduleInWords(monitor.schedule)}</span>
        <span>
          {monitor.last_ping_at ? (
            <>
              Last ping <Timestamp value={monitor.last_ping_at} />
            </>
          ) : (
            "No pings yet"
          )}
        </span>
        {monitor.next_expected_at ? (
          <span>
            Next <Timestamp value={monitor.next_expected_at} />
          </span>
        ) : null}
        {projectName ? <span>{projectName}</span> : null}
      </span>
      {monitor.tags.length > 0 ? (
        <span className="mt-2 flex flex-wrap gap-1">
          {monitor.tags.map((tag) => (
            <Badge key={tag}>{tag}</Badge>
          ))}
        </span>
      ) : null}
    </Link>
  );
}
