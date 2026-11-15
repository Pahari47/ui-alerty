"use client";

import Link from "next/link";
import { ErrorNote, LoadingNote, PageSection } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { useClientResource } from "@/lib/use-client-resource";
import { listMonitors } from "@/features/monitors/api";
import { CreateMonitorForm } from "@/features/monitors/create-monitor-form";
import { statusLabel } from "@/features/monitors/format";
import { groupMonitors, type MonitorSection } from "@/features/monitors/group";
import type { Monitor } from "@/features/monitors/types";
import { listProjects } from "@/features/projects/api";
import type { Project } from "@/features/projects/types";

type MonitorPageData = {
  monitors: Monitor[];
  projects: Project[];
};

async function loadMonitorPage(signal: AbortSignal): Promise<MonitorPageData> {
  const [monitors, projects] = await Promise.all([listMonitors(signal), listProjects(signal)]);
  return { monitors, projects };
}

export function MonitorList() {
  const { state, retry } = useClientResource(loadMonitorPage);

  return (
    <PageSection title="Monitors">
      {state.status === "loading" ? <LoadingNote label="Loading monitors" /> : null}
      {state.status === "error" ? <ErrorNote message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? (
        <MonitorListReady monitors={state.data.monitors} projects={state.data.projects} />
      ) : null}
    </PageSection>
  );
}

function MonitorListReady({
  monitors,
  projects,
}: {
  monitors: Monitor[];
  projects: Project[];
}) {
  const sections = groupMonitors(monitors, projects);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {monitors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink/25 px-6 py-10 text-center">
          <h3 className="text-xl font-semibold text-ink">No monitors yet</h3>
          <p className="mx-auto mt-3 max-w-md text-base leading-6 text-ink/80">
            Create a monitor, then paste its ping command into the job you want watched.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {sections.map((section) => (
            <MonitorGroup key={section.id} section={section} />
          ))}
        </div>
      )}
      <CreateMonitorForm projects={projects} />
    </div>
  );
}

function MonitorGroup({ section }: { section: MonitorSection }) {
  const headingId = `monitor-group-${section.id}`;

  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <h3 id={headingId} className="text-lg font-semibold text-ink">
        {section.title}
      </h3>
      <ul className="mt-3 flex flex-col gap-2">
        {section.monitors.map((monitor) => (
          <li key={monitor.id}>
            <Link
              href={`/monitors/${monitor.id}`}
              className="block rounded-xl border border-ink/15 px-4 py-3 hover:border-ink/40"
            >
              <span className="block break-words text-base font-semibold text-ink">
                {monitor.name}
              </span>
              <span className="mt-1 block text-base text-ink">{statusLabel(monitor.status)}</span>
              <span className="mt-1 block text-base text-ink">
                {monitor.last_ping_at ? (
                  <>
                    Last ping <Timestamp value={monitor.last_ping_at} />
                  </>
                ) : (
                  "No pings yet"
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
