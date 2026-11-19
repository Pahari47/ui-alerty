"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, CircleAlert, CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog } from "@/components/ui/dialog";
import { CheckboxField, SelectField, TextField } from "@/components/ui/field";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/data-card";
import { Page, PageHeader } from "@/components/ui/page";
import { StatBlock } from "@/components/ui/stat-block";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { notifyFormError, useToast } from "@/components/ui/toast";
import { Timestamp } from "@/components/ui/timestamp";
import { ApiError, isAbortError } from "@/lib/api";
import { applyApiError } from "@/lib/form-error";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import {
  cloneMonitor,
  deleteMonitor,
  loadMonitorView,
  pauseMonitor,
  resumeMonitor,
  updateMonitor,
} from "@/features/monitors/api";
import type { Channel } from "@/features/channels/types";
import { CopySnippet } from "@/features/monitors/copy-snippet";
import { MonitorDescriptionForm } from "@/features/monitors/description-form";
import { KeywordFilteringForm } from "@/features/monitors/keyword-filtering-form";
import {
  formatDowntimeSeconds,
  formatUptimePercent,
  graceInWords,
  pingHistoryLabel,
  formatDuration,
  runningStatusLabel,
  scheduleInWords,
  utcMonthLabel,
} from "@/features/monitors/format";
import { projectLabel } from "@/features/monitors/group";
import { MonitorChannels } from "@/features/monitors/monitor-channels";
import {
  cronCommand,
  curlCommand,
  endpointCommand,
  pythonCommand,
  shellCommand,
  shellWithStartCommand,
} from "@/features/monitors/snippets";
import { readSlug, SLUG_HINT } from "@/features/monitors/validation";
import type { Incident, Monitor, MonitorIncidents, MonthDowntime, Ping } from "@/features/monitors/types";
import type { Project } from "@/features/projects/types";

export function MonitorDetail({ id }: { id: string }) {
  const router = useRouter();
  const routerRef = useRef(router);
  const { state, replace, retry } = useClientResource((signal) => loadMonitorView(id, signal));

  useLayoutEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    if (state.status !== "ready" || !state.data.found) return;
    const token = state.data.monitor.ping_token;
    if (token === id) return;
    router.replace(`/monitors/${token}`);
  }, [state, id, router]);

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

  if (state.status === "ready" && state.data.found) {
    const view = state.data;
    return (
      <Page>
        <MonitorReady
          monitor={view.monitor}
          pings={view.pings}
          incidents={view.incidents}
          projects={view.projects}
          channels={view.channels}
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
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader eyebrow={<BackLink />} title="Monitor" />
      {state.status === "loading" ? <LoadingSkeleton label="Loading monitor" rows={4} /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? <MonitorNotFound /> : null}
    </Page>
  );
}

function BackLink() {
  return (
    <Link href="/monitors" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-text">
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
  monitor,
  pings,
  incidents,
  projects,
  channels,
  onMonitor,
}: {
  monitor: Monitor;
  pings: Ping[];
  incidents: MonitorIncidents;
  projects: Project[];
  channels: Channel[];
  onMonitor: (monitor: Monitor) => void;
}) {
  const id = monitor.id;
  const curl = curlCommand(monitor.ping_url);
  const cron = cronCommand(monitor.schedule, monitor.ping_url);
  const statusText = runningStatusLabel(monitor.status, monitor.running);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <PageHeader
        eyebrow={<BackLink />}
        title={monitor.name}
        description={<StatusLine monitor={monitor} />}
        actions={
          <>
            <StatusIndicator tone={monitor.status}>{statusText}</StatusIndicator>
            <MonitorActions id={id} monitor={monitor} onMonitor={onMonitor} />
          </>
        }
      />
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <StatBlock
          label="Status"
          value={<StatusIndicator tone={monitor.status}>{statusText}</StatusIndicator>}
        />
        <StatBlock
          label="Last ping"
          value={
            monitor.last_ping_at ? (
              <Timestamp value={monitor.last_ping_at} />
            ) : (
              <span aria-label="No last ping">—</span>
            )
          }
        />
        <StatBlock
          label="Next expected"
          value={
            monitor.next_expected_at ? (
              <Timestamp value={monitor.next_expected_at} />
            ) : (
              <span className="text-base font-medium text-text-muted">Not scheduled yet</span>
            )
          }
        />
        <StatBlock label="Schedule" value={scheduleInWords(monitor.schedule)} />
      </div>
      <div className="flex flex-col gap-4">
        <ProjectControl id={id} monitor={monitor} projects={projects} onMonitor={onMonitor} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-text-muted">
          <span>Grace {graceInWords(monitor.grace_period_seconds)}</span>
          {monitor.tags.length > 0 ? (
            <span className="flex flex-wrap gap-1">
              {monitor.tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </span>
          ) : null}
        </div>
      </div>
      <HistoryBar pings={pings} />
      <MonitorChannels id={id} monitor={monitor} channels={channels} onMonitor={onMonitor} />
      <Panel>
        <PanelHeader title="Ping commands" description="Send a POST when the job finishes." />
        <PanelBody className="flex flex-col gap-5">
          <OnlyPostSetting id={id} monitor={monitor} onMonitor={onMonitor} />
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <CopySnippet label="Ping URL" code={monitor.ping_url} compact />
            {monitor.slug_ping_url ? (
              <CopySnippet label="Slug URL" code={monitor.slug_ping_url} compact />
            ) : null}
          </div>
          {monitor.slug && !monitor.slug_ping_url ? (
            <p className="max-w-[65ch] text-sm leading-6 text-text-muted">
              Generate a ping key in{" "}
              <Link href="/settings" className="font-medium text-text underline-offset-2 hover:underline">
                Settings
              </Link>{" "}
              to use this URL.
            </p>
          ) : null}
          <CopySnippet label="curl" code={curl} />
          <CopySnippet label="Python" code={pythonCommand(monitor.ping_url)} />
          <CopySnippet
            label="cron"
            code={cron.command}
            note={cron.expressible ? undefined : "Cron cannot express that interval."}
          />
          <CopySnippet label="Shell" code={shellCommand(monitor.ping_url)} />
          <CopySnippet label="Shell with start" code={shellWithStartCommand(monitor.ping_url)} />
          <div className="flex flex-col gap-4 border-t border-border pt-5">
            <h3 className="text-sm font-semibold text-text">Start, fail, and log</h3>
            <CopySnippet label="Start" code={endpointCommand(monitor.ping_url, "/start")} compact />
            <CopySnippet label="Fail" code={endpointCommand(monitor.ping_url, "/fail")} compact />
            <CopySnippet label="Log" code={endpointCommand(monitor.ping_url, "/log")} compact />
          </div>
        </PanelBody>
      </Panel>
      <KeywordFilteringForm id={id} monitor={monitor} onMonitor={onMonitor} />
      <MonitorDescriptionForm id={id} monitor={monitor} onMonitor={onMonitor} />
      <Runbook description={monitor.description} />
      <Panel>
        <PanelHeader title="Ping history" />
        <PanelBody>
        {pings.length === 0 ? (
          <p className="text-sm text-text">No pings yet.</p>
        ) : (
          <ul>
            {pings.map((ping, index) => (
              <li key={ping.id} className={index > 0 ? "border-t border-border" : undefined}>
                <div className="py-3">
                  <p className="text-sm font-medium text-text">
                    {pingHistoryLabel(ping.kind, ping.duration_ms, ping.exit_code)}
                  </p>
                  <p className="mt-1 text-sm text-text-muted">
                    <Timestamp value={ping.received_at} />
                  </p>
                  <PingBody body={ping.body} />
                </div>
              </li>
            ))}
          </ul>
        )}
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Incidents" description="Each row is a period this monitor was down." />
        <PanelBody className="flex flex-col gap-6">
          <DowntimeSummary current={incidents.current_month} previous={incidents.previous_month} />
          <div className="border-t border-border pt-5">
            {incidents.incidents.length === 0 ? (
              <p className="text-sm text-text">No incidents. A missed ping will show up here.</p>
            ) : (
              <IncidentTimeline incidents={incidents.incidents} />
            )}
          </div>
        </PanelBody>
      </Panel>
    </div>
  );
}

function DowntimeSummary({
  current,
  previous,
}: {
  current: MonthDowntime;
  previous: MonthDowntime;
}) {
  return (
    <div className="flex flex-col">
      <MonthSummary month={current} />
      <MonthSummary month={previous} className="mt-6 border-t border-border pt-6" />
    </div>
  );
}

function MonthSummary({ month, className }: { month: MonthDowntime; className?: string }) {
  const label = utcMonthLabel(month.starts_at);
  return (
    <section aria-label={label} className={className}>
      <h3 className="text-sm font-semibold text-text">{label}</h3>
      <div className="mt-3 grid grid-cols-3 gap-x-4">
        <StatBlock label="Incidents" value={month.incident_count} />
        <StatBlock label="Downtime" value={formatDowntimeSeconds(month.downtime_seconds)} />
        <StatBlock label="Uptime" value={formatUptimePercent(month.uptime_percent)} />
      </div>
    </section>
  );
}

function IncidentTimeline({ incidents }: { incidents: Incident[] }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const frame = window.requestAnimationFrame(update);
    const timer = window.setInterval(update, 30000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <ol>
      {incidents.map((incident, index) => {
        const open = incident.resolved_at === null;
        const Icon = open ? CircleAlert : CircleCheck;
        const duration = incidentDuration(incident, now);
        return (
          <li key={incident.id} className="relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3 pb-6 last:pb-0">
            {index < incidents.length - 1 ? (
              <span aria-hidden="true" className="absolute top-5 bottom-0 left-[0.45rem] w-px bg-border" />
            ) : null}
            <Icon
              aria-hidden="true"
              className={`relative z-10 mt-0.5 size-4 ${open ? "text-down" : "text-up"}`}
              strokeWidth={1.75}
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-text">{open ? "Still down" : "Recovered"}</p>
              <p className="mt-0.5 text-sm text-text-muted">Missed ping</p>
              <p className="mt-2 text-sm text-text-muted">
                Started <Timestamp value={incident.started_at} />
              </p>
              <p className="text-sm text-text-muted">
                {incident.resolved_at ? (
                  <>
                    Ended <Timestamp value={incident.resolved_at} />
                  </>
                ) : (
                  "Still open"
                )}
              </p>
              {duration ? <p className="mt-1 text-sm text-text tabular-nums">{duration}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function incidentDuration(incident: Incident, now: number | null): string | null {
  const start = Date.parse(incident.started_at);
  if (Number.isNaN(start)) return null;
  const end = incident.resolved_at ? Date.parse(incident.resolved_at) : now;
  if (end === null || Number.isNaN(end)) return null;
  return formatDuration(Math.max(0, end - start));
}

function Runbook({ description }: { description: string | null }) {
  const titleId = useId();
  const text = description?.trim() ?? "";
  if (!text) return null;

  return (
    <Panel aria-labelledby={titleId}>
      <PanelHeader id={titleId} title="Runbook" />
      <PanelBody>
        <p className="max-w-[65ch] text-sm leading-6 whitespace-pre-wrap break-words text-text">{text}</p>
      </PanelBody>
    </Panel>
  );
}

function HistoryBar({ pings }: { pings: Ping[] }) {
  const recent = pings.slice(0, 40);
  if (recent.length === 0) return null;

  return (
    <div>
      <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">Recent checks</h2>
      <div className="mt-2 flex h-8 overflow-hidden rounded-md border border-border" role="list">
        {recent.map((ping) => (
          <span
            key={ping.id}
            role="listitem"
            title={`${pingHistoryLabel(ping.kind, ping.duration_ms, ping.exit_code)} · ${ping.received_at}`}
            className={`min-w-1 flex-1 ${pingBarClass(ping.kind)}`}
          >
            <span className="sr-only">{pingHistoryLabel(ping.kind, ping.duration_ms, ping.exit_code)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function pingBarClass(kind: Ping["kind"]): string {
  if (kind === "success") return "bg-up";
  if (kind === "fail") return "bg-down";
  if (kind === "start") return "bg-warning";
  return "bg-pending";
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
  const notify = useToast();
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState<boolean | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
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
      notifyFormError(notify, described.form, described.fields, "Could not update this monitor.");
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
    </div>
  );
}

function PingBody({ body }: { body: string | null }) {
  if (!body) return null;
  return (
    <pre className="mt-3 max-h-48 max-w-full min-w-0 overflow-auto rounded-lg bg-code-bg px-3 py-2 font-mono text-[13px] leading-6 whitespace-pre-wrap break-words text-code-text">
      <code>{body}</code>
    </pre>
  );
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

function CloneMonitorDialog({
  id,
  open,
  onClose,
}: {
  id: string;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const fieldId = useId();
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const [slug, setSlug] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const read = readSlug(slug);
    if ("error" in read) {
      setFieldError(read.error);
      setFormError(null);
      document.getElementById(fieldId)?.focus();
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setFieldError(undefined);
    setFormError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const created = await cloneMonitor(id, read.slug);
      if (request !== requestRef.current) return;
      router.push(`/monitors/${created.ping_token}`);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["slug"]);
      setFieldError(described.fields.slug);
      setFormError(described.form ?? (described.fields.slug ? null : messageOf(caught, "Could not clone this monitor.")));
      if (described.fields.slug) document.getElementById(fieldId)?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      title="Clone this monitor"
      description="The copy keeps the schedule. Give it a slug, or leave the field blank."
      onClose={onClose}
      dismissible={!pending}
      initialFocus="field"
    >
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
        <TextField
          id={fieldId}
          label="Slug"
          name="slug"
          value={slug}
          disabled={pending}
          maxLength={100}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="nightly-backup"
          error={fieldError}
          hint={SLUG_HINT}
          onChange={(value) => {
            setSlug(value);
            setFieldError(undefined);
            setFormError(null);
          }}
        />
        {formError ? (
          <p role="alert" className="text-sm leading-6 text-text">
            {formError}
          </p>
        ) : null}
        <Button type="submit" className="w-full" pending={pending} pendingLabel="Cloning">
          Clone monitor
        </Button>
      </form>
    </Dialog>
  );
}

type MonitorAction = "pause" | "resume" | "delete";

function ProjectControl({
  id,
  monitor,
  projects,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  projects: Project[];
  onMonitor: (monitor: Monitor) => void;
}) {
  const selectId = useId();
  const notify = useToast();
  const [pending, setPending] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const current = monitor.project_id ?? "";
  const value = draft ?? current;
  const options = projectOptions(projects, monitor.project_id);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  async function move(next: string) {
    if (!next || next === current || pendingRef.current) return;
    pendingRef.current = true;
    setDraft(next);
    setPending(true);
    setFieldError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateMonitor(id, { project_id: next });
      if (request !== requestRef.current) return;
      onMonitor(updated);
      setDraft(null);
      pendingRef.current = false;
      setPending(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      setDraft(null);
      const described = applyApiError(caught, ["project_id"]);
      setFieldError(described.fields.project_id ?? null);
      notifyFormError(notify, described.form, described.fields, "Could not move this monitor.");
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-xs" aria-busy={pending || undefined}>
      <SelectField
        id={selectId}
        label="Project"
        name="project_id"
        value={value}
        options={options}
        disabled={pending}
        error={fieldError ?? undefined}
        onChange={(next) => {
          void move(next);
        }}
      />
    </div>
  );
}

function projectOptions(
  projects: Project[],
  projectId: string | null,
): Array<{ value: string; label: string }> {
  const options = projects.map((project) => ({ value: project.id, label: project.name }));
  if (projectId && !options.some((option) => option.value === projectId)) {
    options.unshift({ value: projectId, label: projectLabel(projects, projectId) });
  }
  if (!projectId) options.unshift({ value: "", label: "Choose a project" });
  return options;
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
  const notify = useToast();
  const [pending, setPending] = useState<MonitorAction | null>(null);
  const [cloneOpen, setCloneOpen] = useState(false);
  const [cloneSession, setCloneSession] = useState(0);
  const requestRef = useRef(0);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  async function run(action: MonitorAction) {
    if (pending) return;
    setPending(action);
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
      notify?.error(messageOf(caught, "Could not update this monitor."));
      setPending(null);
    }
  }

  const busy = pending !== null;
  const canPause =
    monitor.status === "new" || monitor.status === "up" || monitor.status === "down";

  return (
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
        <Button
          type="button"
          variant="secondary"
          disabled={busy || cloneOpen}
          onClick={() => {
            setCloneSession((value) => value + 1);
            setCloneOpen(true);
          }}
        >
          Clone
        </Button>
        <CloneMonitorDialog
          key={cloneSession}
          id={id}
          open={cloneOpen}
          onClose={() => {
            setCloneOpen(false);
          }}
        />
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
