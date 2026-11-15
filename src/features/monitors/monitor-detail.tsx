"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { ErrorNote, LoadingNote, PageSection } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { authLinkClass, secondaryButtonClass } from "@/features/auth/classes";
import { ApiError, isAbortError } from "@/lib/api";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import {
  deleteMonitor,
  loadMonitorView,
  pauseMonitor,
  resumeMonitor,
} from "@/features/monitors/api";
import { CopySnippet } from "@/features/monitors/copy-snippet";
import { graceInWords, pingKindLabel, scheduleInWords, statusLabel } from "@/features/monitors/format";
import { projectLabel } from "@/features/monitors/group";
import { cronCommand, curlCommand, endpointCommand, pythonCommand } from "@/features/monitors/snippets";
import type { Incident, Monitor, Ping } from "@/features/monitors/types";
import type { Project } from "@/features/projects/types";


export function MonitorDetail({ id }: { id: string }) {
  const router = useRouter();
  const routerRef = useRef(router);
  const { state, replace, retry } = useClientResource((signal) => loadMonitorView(id, signal));

  useLayoutEffect(() => {
    routerRef.current = router;
  }, [router]);

  const waiting =
    state.status === "ready" &&
    state.data.found &&
    state.data.monitor.status === "new" &&
    state.data.monitor.last_ping_at === null &&
    state.data.pings.length === 0;

  useEffect(() => {
    if (!waiting) return;
    let active = true;
    let controller: AbortController | null = null;
    const timer = window.setInterval(() => {
      controller?.abort();
      const next = new AbortController();
      controller = next;
      void loadMonitorView(id, next.signal)
        .then((data) => {
          if (!active) return;
          replace({ status: "ready", data });
        })
        .catch((error: unknown) => {
          if (!active || isAbortError(error)) return;
          if (error instanceof ApiError && error.status === 401) {
            routerRef.current.replace("/login");
            return;
          }
          replace({
            status: "error",
            message: messageOf(error, "Could not refresh this monitor."),
          });
        });
    }, 5000);

    return () => {
      active = false;
      controller?.abort();
      window.clearInterval(timer);
    };
  }, [waiting, id, replace]);

  const title =
    state.status === "ready" && state.data.found ? state.data.monitor.name : "Monitor";

  return (
    <PageSection
      title={title}
      eyebrow={
        <Link href="/" className={`${authLinkClass} inline-flex min-h-11 items-center self-start`}>
          All monitors
        </Link>
      }
    >
      {state.status === "loading" ? <LoadingNote label="Loading monitor" /> : null}
      {state.status === "error" ? <ErrorNote message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" && !state.data.found ? <MonitorNotFound /> : null}
      {state.status === "ready" && state.data.found ? (
        <MonitorReady
          id={id}
          monitor={state.data.monitor}
          pings={state.data.pings}
          incidents={state.data.incidents}
          projects={state.data.projects}
          onMonitor={(monitor) => {
            replace((current) => {
              if (current.status !== "ready" || !current.data.found) return current;
              return {
                status: "ready",
                data: { ...current.data, monitor },
              };
            });
          }}
        />
      ) : null}
    </PageSection>
  );
}

function MonitorNotFound() {
  return (
    <div className="max-w-md rounded-2xl border border-ink/15 px-5 py-6">
      <h3 className="text-xl font-semibold text-ink">Monitor not found</h3>
      <p className="mt-2 text-base text-ink">That monitor is not in this workspace.</p>
      <Link href="/" className={`${authLinkClass} mt-4 inline-flex min-h-11 items-center`}>
        All monitors
      </Link>
    </div>
  );
}

function MonitorReady({
  id,
  monitor,
  pings,
  incidents,
  projects,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  pings: Ping[];
  incidents: Incident[];
  projects: Project[];
  onMonitor: (monitor: Monitor) => void;
}) {
  const curl = curlCommand(monitor.ping_url);
  const cron = cronCommand(monitor.schedule, curl);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <p className="text-xl font-semibold text-ink">
        <StatusLine monitor={monitor} />
      </p>
      <dl className="grid gap-4 sm:grid-cols-2">
        <Fact term="Status">{statusLabel(monitor.status)}</Fact>
        <Fact term="Last ping">
          {monitor.last_ping_at ? <Timestamp value={monitor.last_ping_at} /> : "No pings yet"}
        </Fact>
        <Fact term="Next expected">
          {monitor.next_expected_at ? (
            <Timestamp value={monitor.next_expected_at} />
          ) : (
            "Not scheduled yet"
          )}
        </Fact>
        <Fact term="Project">{projectLabel(projects, monitor.project_id)}</Fact>
        <Fact term="Tags">{monitor.tags.length === 0 ? "None" : monitor.tags.join(", ")}</Fact>
        <Fact term="Grace">{graceInWords(monitor.grace_period_seconds)}</Fact>
        <Fact term="Schedule">{scheduleInWords(monitor.schedule)}</Fact>
      </dl>
      <MonitorActions id={id} monitor={monitor} onMonitor={onMonitor} />
      <section className="min-w-0">
        <h3 className="text-lg font-semibold text-ink">Ping commands</h3>
        <div className="mt-4 flex flex-col gap-5">
          <CopySnippet label="curl" code={curl} />
          <CopySnippet label="Python" code={pythonCommand(monitor.ping_url)} />
          <CopySnippet
            label="cron"
            code={cron.command}
            note={cron.expressible ? undefined : "Cron cannot express that interval."}
          />
        </div>
        <div className="mt-6 flex flex-col gap-4">
          <p className="text-sm font-bold text-ink">Start and fail</p>
          <CopySnippet label="Start" code={endpointCommand(monitor.ping_url, "/start")} compact />
          <CopySnippet label="Fail" code={endpointCommand(monitor.ping_url, "/fail")} compact />
        </div>
      </section>
      <section>
        <h3 className="text-lg font-semibold text-ink">Ping history</h3>
        {pings.length === 0 ? (
          <p className="mt-3 text-base text-ink">No pings yet</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {pings.map((ping) => (
              <li key={ping.id} className="rounded-xl border border-ink/15 px-4 py-3">
                <p className="text-base font-semibold text-ink">{pingKindLabel(ping.kind)}</p>
                <p className="mt-1 text-base text-ink">
                  <Timestamp value={ping.received_at} />
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h3 className="text-lg font-semibold text-ink">Incidents</h3>
        {incidents.length === 0 ? (
          <p className="mt-3 text-base text-ink">No incidents</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {incidents.map((incident) => (
              <li key={incident.id} className="rounded-xl border border-ink/15 px-4 py-3 text-base text-ink">
                {incident.resolved_at === null ? (
                  <>
                    Open since <Timestamp value={incident.started_at} />
                  </>
                ) : (
                  <>
                    Resolved <Timestamp value={incident.resolved_at} />
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatusLine({ monitor }: { monitor: Monitor }): ReactNode {
  if (monitor.status === "up") {
    return monitor.last_ping_at ? (
      <>
        Up. Last ping <Timestamp value={monitor.last_ping_at} />.
      </>
    ) : (
      "Up."
    );
  }
  if (monitor.status === "new") return "New. Waiting for the first ping.";
  if (monitor.status === "down") {
    return monitor.last_ping_at ? (
      <>
        Down. Last ping <Timestamp value={monitor.last_ping_at} />.
      </>
    ) : (
      "Down."
    );
  }
  return "Paused.";
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-bold text-ink">{term}</dt>
      <dd className="mt-1 break-words text-base text-ink">{children}</dd>
    </div>
  );
}

function MonitorActions({
  id,
  monitor,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  onMonitor: (monitor: Monitor) => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<"pause" | "resume" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  async function run(action: "pause" | "resume" | "delete") {
    if (pending) return;
    setPending(action);
    setError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      if (action === "delete") {
        await deleteMonitor(id);
        if (request !== requestRef.current) return;
        router.push("/");
        return;
      }
      const updated = action === "pause" ? await pauseMonitor(id) : await resumeMonitor(id);
      if (request !== requestRef.current) return;
      onMonitor(updated);
      setPending(null);
    } catch (caught) {
      if (request !== requestRef.current) return;
      setError(messageOf(caught, "Could not update this monitor."));
      setPending(null);
    }
  }

  const busy = pending !== null;
  const canPause =
    monitor.status === "new" || monitor.status === "up" || monitor.status === "down";

  return (
    <div className="flex max-w-xl flex-col gap-3">
      {error ? (
        <p role="alert" className="text-sm font-medium text-ink">
          {error}
        </p>
      ) : null}
      {canPause ? (
        <button
          type="button"
          className={`${secondaryButtonClass} w-full sm:w-auto`}
          disabled={busy}
          aria-busy={pending === "pause"}
          onClick={() => {
            void run("pause");
          }}
        >
          {pending === "pause" ? "Pausing" : "Pause"}
        </button>
      ) : null}
      {monitor.status === "paused" ? (
        <button
          type="button"
          className={`${secondaryButtonClass} w-full sm:w-auto`}
          disabled={busy}
          aria-busy={pending === "resume"}
          onClick={() => {
            void run("resume");
          }}
        >
          {pending === "resume" ? "Resuming" : "Resume"}
        </button>
      ) : null}
      <ConfirmAction
        label="Delete"
        question="Delete this monitor? Its ping URL will stop working."
        confirmLabel="Delete monitor"
        pendingLabel="Deleting"
        pending={pending === "delete"}
        disabled={busy && pending !== "delete"}
        onConfirm={() => {
          void run("delete");
        }}
      />
    </div>
  );
}
