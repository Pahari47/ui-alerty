"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { DataCard } from "@/components/ui/data-card";
import { EmptyState } from "@/components/ui/empty-state";
import { CheckboxField } from "@/components/ui/field";
import { Page, PageHeader, SectionHeader } from "@/components/ui/page";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { ErrorState, FormAlert, LoadingSkeleton } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { ApiError, isAbortError } from "@/lib/api";
import { applyApiError } from "@/lib/form-error";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import {
  deleteMonitor,
  loadMonitorView,
  pauseMonitor,
  resumeMonitor,
  updateMonitor,
} from "@/features/monitors/api";
import type { Channel } from "@/features/channels/types";
import { CopySnippet } from "@/features/monitors/copy-snippet";
import {
  graceInWords,
  pingHistoryLabel,
  runningStatusLabel,
  scheduleInWords,
} from "@/features/monitors/format";
import { projectLabel } from "@/features/monitors/group";
import { MonitorChannels } from "@/features/monitors/monitor-channels";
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
    <Page>
      <PageHeader
        eyebrow={<BackLink />}
        title={title}
        description={
          state.status === "ready" && state.data.found ? <StatusLine monitor={state.data.monitor} /> : undefined
        }
        actions={
          state.status === "ready" && state.data.found ? (
            <StatusIndicator tone={state.data.monitor.status}>
              {runningStatusLabel(state.data.monitor.status, state.data.monitor.running)}
            </StatusIndicator>
          ) : null
        }
      />
      {state.status === "loading" ? <LoadingSkeleton label="Loading monitor" rows={4} /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" && !state.data.found ? <MonitorNotFound /> : null}
      {state.status === "ready" && state.data.found ? (
        <MonitorReady
          id={id}
          monitor={state.data.monitor}
          pings={state.data.pings}
          incidents={state.data.incidents}
          projects={state.data.projects}
          channels={state.data.channels}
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
    </Page>
  );
}

function BackLink() {
  return (
    <Link href="/monitors" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-ink">
      <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
      Monitors
    </Link>
  );
}

function MonitorNotFound() {
  return (
    <EmptyState
      title="Monitor not found"
      description="That monitor is not in this workspace."
      action={
        <Link href="/monitors" className={buttonClass("secondary")}>
          All monitors
        </Link>
      }
    />
  );
}

function MonitorReady({
  id,
  monitor,
  pings,
  incidents,
  projects,
  channels,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  pings: Ping[];
  incidents: Incident[];
  projects: Project[];
  channels: Channel[];
  onMonitor: (monitor: Monitor) => void;
}) {
  const curl = curlCommand(monitor.ping_url);
  const cron = cronCommand(monitor.schedule, monitor.ping_url);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <DataCard className="px-4 py-4 sm:px-5">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Fact term="Status">{runningStatusLabel(monitor.status, monitor.running)}</Fact>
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
          <Fact term="Tags">
            {monitor.tags.length === 0 ? (
              "None"
            ) : (
              <span className="flex flex-wrap gap-1">
                {monitor.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </span>
            )}
          </Fact>
          <Fact term="Grace">{graceInWords(monitor.grace_period_seconds)}</Fact>
          <Fact term="Schedule">{scheduleInWords(monitor.schedule)}</Fact>
        </dl>
      </DataCard>
      <section className="min-w-0">
        <SectionHeader title="Badge" />
        <div className="mt-4 flex flex-col gap-5">
          <CopySnippet
            label="Badge"
            code={monitor.badge_url}
            note="The image is up unless this monitor is down. Add ?format=json or ?format=shields for the other forms."
          />
          {monitor.tags.map((tag) => {
            const badgeUrl = tagBadgeUrl(monitor, tag);
            if (!badgeUrl) return null;
            return <CopySnippet key={tag} label={`Badge for ${tag}`} code={badgeUrl} compact />;
          })}
        </div>
      </section>
      <MonitorActions id={id} monitor={monitor} onMonitor={onMonitor} />
      <MonitorChannels id={id} monitor={monitor} channels={channels} onMonitor={onMonitor} />
      <section className="min-w-0">
        <SectionHeader title="Ping commands" />
        <div className="mt-4 flex flex-col gap-5">
          <OnlyPostSetting id={id} monitor={monitor} onMonitor={onMonitor} />
          <CopySnippet label="curl" code={curl} />
          <CopySnippet label="Python" code={pythonCommand(monitor.ping_url)} />
          <CopySnippet
            label="cron"
            code={cron.command}
            note={cron.expressible ? undefined : "Cron cannot express that interval."}
          />
        </div>
        <div className="mt-6 flex flex-col gap-4">
          <h3 className="text-sm font-semibold text-ink">Start, fail, and log</h3>
          <CopySnippet label="Start" code={endpointCommand(monitor.ping_url, "/start")} compact />
          <CopySnippet label="Fail" code={endpointCommand(monitor.ping_url, "/fail")} compact />
          <CopySnippet label="Log" code={endpointCommand(monitor.ping_url, "/log")} compact />
        </div>
      </section>
      <section className="min-w-0">
        <SectionHeader title="Ping history" />
        {pings.length === 0 ? (
          <p className="mt-3 text-sm text-ink">No pings yet</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {pings.map((ping) => (
              <li key={ping.id} className="min-w-0">
                <DataCard className="px-4 py-3">
                  <p className="text-sm font-semibold text-ink">
                    {pingHistoryLabel(ping.kind, ping.duration_ms, ping.exit_code)}
                  </p>
                  <p className="mt-1 text-sm text-ink">
                    <Timestamp value={ping.received_at} />
                  </p>
                  <PingBody body={ping.body} />
                </DataCard>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <SectionHeader title="Incidents" />
        {incidents.length === 0 ? (
          <p className="mt-3 text-sm text-ink">No incidents</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {incidents.map((incident) => (
              <li key={incident.id}>
                <DataCard className="px-4 py-3 text-sm text-ink">
                  {incident.resolved_at === null ? (
                    <>
                      Open since <Timestamp value={incident.started_at} />
                    </>
                  ) : (
                    <>
                      Resolved <Timestamp value={incident.resolved_at} />
                    </>
                  )}
                </DataCard>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function OnlyPostSetting({
  id,
  monitor,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  onMonitor: (monitor: Monitor) => void;
}) {
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState<boolean | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const checked = draft ?? monitor.only_post;

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  async function save(next: boolean) {
    if (pendingRef.current) return;
    const previous = draft ?? monitor.only_post;
    if (next === previous) return;
    pendingRef.current = true;
    setDraft(next);
    setPending(true);
    setFieldError(null);
    setFormError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateMonitor(id, { only_post: next });
      if (request !== requestRef.current) return;
      onMonitor(updated);
      setDraft(null);
      pendingRef.current = false;
      setPending(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["only_post"]);
      setFieldError(described.fields.only_post ?? null);
      setFormError(described.form);
      setDraft(null);
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5" aria-busy={pending || undefined}>
      <CheckboxField
        id="monitor-only-post"
        label="Only POST"
        checked={checked}
        disabled={pending}
        hint="Stops chat and email previews from checking the job in."
        error={fieldError ?? undefined}
        onChange={(value) => {
          void save(value);
        }}
      />
      <FormAlert message={formError} />
    </div>
  );
}

function PingBody({ body }: { body: string | null }) {
  if (!body) return null;
  return (
    <pre className="mt-3 max-h-48 max-w-full min-w-0 overflow-auto rounded-lg bg-ink px-3 py-2 font-mono text-[13px] leading-6 whitespace-pre-wrap break-words text-paper">
      <code>{body}</code>
    </pre>
  );
}

function tagBadgeUrl(monitor: Monitor, tag: string): string | null {
  const match = monitor.tag_badges.find((item) => item.tag === tag);
  if (!match?.badge_url) return null;
  return match.badge_url;
}

function StatusLine({ monitor }: { monitor: Monitor }): ReactNode {
  const running = monitor.running && monitor.status !== "paused";
  if (monitor.status === "up") {
    return monitor.last_ping_at ? (
      <>
        {running ? "Up, running." : "Up."} Last ping <Timestamp value={monitor.last_ping_at} />.
      </>
    ) : running ? (
      "Up, running."
    ) : (
      "Up."
    );
  }
  if (monitor.status === "new") {
    return running ? "New, running. Waiting for the first ping." : "New. Waiting for the first ping.";
  }
  if (monitor.status === "down") {
    return monitor.last_ping_at ? (
      <>
        {running ? "Down, running." : "Down."} Last ping <Timestamp value={monitor.last_ping_at} />.
      </>
    ) : running ? (
      "Down, running."
    ) : (
      "Down."
    );
  }
  return "Paused.";
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted">{term}</dt>
      <dd className="mt-1 text-sm break-words text-ink">{children}</dd>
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
        router.push("/monitors");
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
    <div className="flex flex-col gap-3">
      {error ? (
        <p role="alert" className="text-sm font-medium text-ink">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {canPause ? (
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            aria-busy={pending === "pause"}
            pending={pending === "pause"}
            pendingLabel="Pausing"
            onClick={() => {
              void run("pause");
            }}
          >
            Pause
          </Button>
        ) : null}
        {monitor.status === "paused" ? (
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            aria-busy={pending === "resume"}
            pending={pending === "resume"}
            pendingLabel="Resuming"
            onClick={() => {
              void run("resume");
            }}
          >
            Resume
          </Button>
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
    </div>
  );
}
