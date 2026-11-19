"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Check, CircleAlert, CircleCheck, Copy, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { copyText } from "@/components/ui/copy-text";
import { cx } from "@/components/ui/cx";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog } from "@/components/ui/dialog";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/data-card";
import { Page, PageHeader } from "@/components/ui/page";
import { IconButton } from "@/components/ui/icon-button";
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
  goCommand,
  nodeCommand,
  phpCommand,
  powershellCommand,
  pythonCommand,
  rubyCommand,
  shellCommand,
  shellWithStartCommand,
} from "@/features/monitors/snippets";
import { DESCRIPTION_HINT, readDescription, readSlug, SLUG_HINT } from "@/features/monitors/validation";
import type { Incident, Monitor, MonitorIncidents, MonthDowntime, Ping } from "@/features/monitors/types";
import type { Project } from "@/features/projects/types";

const EXAMPLES = [
  { id: "shell", label: "Shell" },
  { id: "shell-start", label: "Shell with start" },
  { id: "curl", label: "curl" },
  { id: "python", label: "Python" },
  { id: "cron", label: "cron" },
  { id: "ruby", label: "Ruby" },
  { id: "php", label: "PHP" },
  { id: "go", label: "Go" },
  { id: "node", label: "Node" },
  { id: "powershell", label: "PowerShell" },
  { id: "start", label: "Start" },
  { id: "fail", label: "Fail" },
  { id: "log", label: "Log" },
] as const;

type ExampleId = (typeof EXAMPLES)[number]["id"];
type PingMode = "uuid" | "slug";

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
  const statusText = runningStatusLabel(monitor.status, monitor.running);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <div className="flex flex-col gap-4">
        <BackLink />
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between lg:gap-24">
          <div className="flex min-w-0 flex-col gap-2 lg:max-w-sm lg:shrink-0">
            <NameEditor id={id} monitor={monitor} onMonitor={onMonitor} />
            <DescriptionEditor id={id} monitor={monitor} onMonitor={onMonitor} />
            {monitor.tags.length > 0 ? (
              <span className="flex flex-wrap gap-1">
                {monitor.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </span>
            ) : null}
          </div>
          <div className="flex min-w-0 flex-row flex-nowrap items-start gap-x-8 overflow-x-auto lg:ml-auto lg:overflow-visible">
            <StatBlock
              label="Status"
              value={<StatusIndicator tone={monitor.status}>{statusText}</StatusIndicator>}
            />
            <StatBlock label="Grace" value={graceInWords(monitor.grace_period_seconds)} />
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
            <StatBlock
              label="Schedule"
              value={<span className="break-words">{scheduleInWords(monitor.schedule)}</span>}
            />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-8 lg:col-span-2">
          <PingGuide id={id} monitor={monitor} onMonitor={onMonitor} />
          <KeywordFilteringForm id={id} monitor={monitor} onMonitor={onMonitor} />
          <MonitorChannels id={id} monitor={monitor} channels={channels} onMonitor={onMonitor} />
          <MonitorActions id={id} monitor={monitor} projects={projects} onMonitor={onMonitor} />
        </div>
        <div className="flex min-w-0 flex-col gap-8">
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
        </div>
      </div>
    </div>
  );
}

function readName(value: string): { name: string } | { error: string } {
  const name = value.trim();
  if (!name) return { error: "Enter a name." };
  if (name.length > 200) return { error: "Name must be between 1 and 200 characters." };
  return { name };
}

function NameEditor({
  id,
  monitor,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  onMonitor: (monitor: Monitor) => void;
}) {
  const fieldId = useId();
  const notify = useToast();
  const renameRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(monitor.name);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (editing) {
      document.getElementById(fieldId)?.focus();
      return;
    }
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    renameRef.current?.focus();
  }, [editing, fieldId]);

  function begin() {
    setDraft(monitor.name);
    setError(null);
    setEditing(true);
  }

  function cancel() {
    if (pendingRef.current) return;
    restoreFocus.current = true;
    setDraft(monitor.name);
    setError(null);
    setEditing(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const read = readName(draft);
    if ("error" in read) {
      setError(read.error);
      document.getElementById(fieldId)?.focus();
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateMonitor(id, { name: read.name });
      if (request !== requestRef.current) return;
      onMonitor(updated);
      notify?.("Name saved");
      restoreFocus.current = true;
      pendingRef.current = false;
      setPending(false);
      setEditing(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["name"]);
      setError(described.fields.name ?? described.form ?? "Could not rename this monitor.");
      document.getElementById(fieldId)?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  if (!editing) {
    return (
      <div className="flex min-w-0 items-start gap-1">
        <h1 className="min-w-0 text-page font-semibold tracking-tight break-words text-text">{monitor.name}</h1>
        <IconButton ref={renameRef} label="Rename name" className="sm:size-9" onClick={begin}>
          <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </IconButton>
      </div>
    );
  }

  return (
    <form
      className="flex max-w-xl flex-col gap-3"
      noValidate
      onSubmit={(event) => {
        void onSubmit(event);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          cancel();
        }
      }}
    >
      <h1 className="sr-only">{monitor.name}</h1>
      <TextField
        id={fieldId}
        label="Name"
        name="name"
        value={draft}
        disabled={pending}
        maxLength={200}
        autoComplete="off"
        error={error ?? undefined}
        onChange={(value) => {
          setDraft(value);
          setError(null);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={pending} pendingLabel="Saving name">
          Save
        </Button>
        <Button type="button" variant="secondary" disabled={pending} onClick={cancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function DescriptionEditor({
  id,
  monitor,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  onMonitor: (monitor: Monitor) => void;
}) {
  const fieldId = useId();
  const notify = useToast();
  const renameRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(monitor.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const text = monitor.description?.trim() ?? "";

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (editing) {
      document.getElementById(fieldId)?.focus();
      return;
    }
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    renameRef.current?.focus();
  }, [editing, fieldId]);

  function begin() {
    setDraft(monitor.description ?? "");
    setError(null);
    setEditing(true);
  }

  function cancel() {
    if (pendingRef.current) return;
    restoreFocus.current = true;
    setDraft(monitor.description ?? "");
    setError(null);
    setEditing(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const read = readDescription(draft);
    if ("error" in read) {
      setError(read.error);
      document.getElementById(fieldId)?.focus();
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateMonitor(id, { description: read.description });
      if (request !== requestRef.current) return;
      onMonitor(updated);
      notify?.("Description saved");
      restoreFocus.current = true;
      pendingRef.current = false;
      setPending(false);
      setEditing(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["description"]);
      setError(described.fields.description ?? described.form ?? "Could not save the description.");
      document.getElementById(fieldId)?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  if (!editing) {
    return (
      <div className="flex min-w-0 items-start gap-1">
        <p
          className={cx(
            "max-w-[65ch] text-sm leading-6",
            text ? "break-words whitespace-pre-wrap text-text" : "text-text-muted",
          )}
        >
          {text || "Add a description"}
        </p>
        <IconButton ref={renameRef} label="Rename description" className="sm:size-9" onClick={begin}>
          <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </IconButton>
      </div>
    );
  }

  return (
    <form
      className="flex max-w-xl flex-col gap-3"
      noValidate
      onSubmit={(event) => {
        void onSubmit(event);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          cancel();
        }
      }}
    >
      <TextAreaField
        id={fieldId}
        label="Description"
        name="description"
        value={draft}
        disabled={pending}
        maxLength={2000}
        rows={3}
        error={error ?? undefined}
        hint={DESCRIPTION_HINT}
        onChange={(value) => {
          setDraft(value);
          setError(null);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={pending} pendingLabel="Saving description">
          Save
        </Button>
        <Button type="button" variant="secondary" disabled={pending} onClick={cancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function PingGuide({
  id,
  monitor,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  onMonitor: (monitor: Monitor) => void;
}) {
  const exampleId = useId();
  const [mode, setMode] = useState<PingMode>("uuid");
  const [example, setExample] = useState<ExampleId>("shell");
  const address = pingAddress(monitor, mode);
  const selected = EXAMPLES.find((item) => item.id === example) ?? EXAMPLES[0];
  const snippet = exampleSnippet(selected.id, monitor);

  return (
    <Panel>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <h2 className="text-xl font-semibold text-text">Ping Guide</h2>
        <UrlModeToggle mode={mode} onChange={setMode} />
      </div>
      <PanelBody className="flex flex-col gap-5">
        <UrlRow text={address.text} copyable={address.copyable} />
        <p className="max-w-[65ch] text-sm leading-6 text-text">Check in by sending an HTTP request.</p>
        <OnlyPostSetting id={id} monitor={monitor} onMonitor={onMonitor} />
        <div className="flex flex-col gap-4 border-t border-border pt-5">
          <div className="w-full max-w-xs">
            <SelectField
              id={exampleId}
              label="Example"
              name="example"
              value={selected.id}
              options={EXAMPLES.map((item) => ({ value: item.id, label: item.label }))}
              onChange={(value) => {
                if (isExampleId(value)) setExample(value);
              }}
            />
          </div>
          <CopySnippet key={selected.id} label={selected.label} code={snippet.code} note={snippet.note} />
        </div>
      </PanelBody>
    </Panel>
  );
}

function UrlModeToggle({ mode, onChange }: { mode: PingMode; onChange: (mode: PingMode) => void }) {
  const options: Array<{ value: PingMode; label: string }> = [
    { value: "uuid", label: "UUID" },
    { value: "slug", label: "Slug" },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Ping URL"
      className="inline-flex rounded-md border border-border bg-bg p-0.5"
      onKeyDown={(event) => {
        if (
          event.key !== "ArrowRight" &&
          event.key !== "ArrowLeft" &&
          event.key !== "ArrowDown" &&
          event.key !== "ArrowUp"
        ) {
          return;
        }
        event.preventDefault();
        const next: PingMode = mode === "uuid" ? "slug" : "uuid";
        onChange(next);
        event.currentTarget.querySelector<HTMLButtonElement>(`[data-mode="${next}"]`)?.focus();
      }}
    >
      {options.map((option) => {
        const selected = mode === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            data-mode={option.value}
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            className={cx(
              "min-h-11 rounded-md px-3 text-sm font-medium transition-colors duration-150 sm:min-h-8",
              selected ? "bg-surface text-text" : "text-text-muted hover:text-text",
            )}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function pingAddress(monitor: Monitor, mode: PingMode): { text: string; copyable: boolean } {
  if (mode === "uuid") return { text: monitor.ping_url, copyable: true };
  if (monitor.slug === null) return { text: "Slug was not created.", copyable: false };
  if (monitor.slug_ping_url === null) return { text: `{pingkey}/${monitor.slug}`, copyable: true };
  return { text: monitor.slug_ping_url, copyable: true };
}

function UrlRow({ text, copyable }: { text: string; copyable: boolean }) {
  const notify = useToast();
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const copied = copiedText === text;

  useEffect(() => {
    if (copiedText === null) return;
    const timer = window.setTimeout(() => setCopiedText(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedText]);

  async function onCopy() {
    if (!copyable) return;
    try {
      await copyText(text);
      setCopiedText(text);
    } catch {
      setCopiedText(null);
      notify?.error("Could not copy. Select the text and copy it manually.");
    }
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <code
        className="min-h-9 min-w-0 flex-1 truncate rounded-md border border-border bg-surface-muted px-3 py-2 font-mono text-[13px] leading-5 text-text"
        title={text}
      >
        {text}
      </code>
      <div className="flex shrink-0 items-center gap-2">
        <IconButton
          label={copied ? "Copied ping URL" : "Copy ping URL"}
          className="border border-border bg-surface sm:size-9"
          disabled={!copyable}
          onClick={() => {
            void onCopy();
          }}
        >
          {copied ? (
            <Check aria-hidden="true" className="size-4" strokeWidth={1.75} />
          ) : (
            <Copy aria-hidden="true" className="size-4" strokeWidth={1.75} />
          )}
        </IconButton>
        {copied ? (
          <span role="status" className="text-sm font-medium text-text">
            Copied
          </span>
        ) : null}
      </div>
    </div>
  );
}

function isExampleId(value: string): value is ExampleId {
  return EXAMPLES.some((item) => item.id === value);
}

function exampleSnippet(example: ExampleId, monitor: Monitor): { code: string; note?: string } {
  const url = monitor.ping_url;
  switch (example) {
    case "shell":
      return { code: shellCommand(url) };
    case "shell-start":
      return { code: shellWithStartCommand(url) };
    case "curl":
      return { code: curlCommand(url) };
    case "python":
      return { code: pythonCommand(url) };
    case "cron": {
      const cron = cronCommand(monitor.schedule, url);
      return {
        code: cron.command,
        note: cron.expressible ? undefined : "Cron cannot express that interval.",
      };
    }
    case "ruby":
      return { code: rubyCommand(url) };
    case "php":
      return { code: phpCommand(url) };
    case "go":
      return { code: goCommand(url) };
    case "node":
      return { code: nodeCommand(url) };
    case "powershell":
      return { code: powershellCommand(url) };
    case "start":
      return { code: endpointCommand(url, "/start") };
    case "fail":
      return { code: endpointCommand(url, "/fail") };
    case "log":
      return { code: endpointCommand(url, "/log") };
  }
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
    <pre className="mt-3 max-h-48 max-w-full min-w-0 overflow-auto rounded-lg bg-code-bg px-3 py-2 font-mono text-[13px] leading-6 break-words whitespace-pre-wrap text-code-text">
      <code>{body}</code>
    </pre>
  );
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

function TransferMonitorDialog({
  id,
  monitor,
  projects,
  open,
  onClose,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  projects: Project[];
  open: boolean;
  onClose: () => void;
  onMonitor: (monitor: Monitor) => void;
}) {
  const fieldId = useId();
  const destinations = projects.filter((project) => project.id !== monitor.project_id);
  const [projectId, setProjectId] = useState(destinations[0]?.id ?? "");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const placed = monitor.project_id
    ? `This monitor is in ${projectLabel(projects, monitor.project_id)}.`
    : "This monitor is not in a project.";

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    if (!projectId || projectId === monitor.project_id) {
      setFieldError("Choose a project.");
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
      const updated = await updateMonitor(id, { project_id: projectId });
      if (request !== requestRef.current) return;
      onMonitor(updated);
      pendingRef.current = false;
      setPending(false);
      onClose();
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["project_id"]);
      setFieldError(described.fields.project_id);
      setFormError(
        described.form ??
          (described.fields.project_id ? null : messageOf(caught, "Could not transfer this monitor.")),
      );
      if (described.fields.project_id) document.getElementById(fieldId)?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      title="Transfer to another project"
      description={
        destinations.length === 0
          ? `${placed} Create another project before transferring it.`
          : `${placed} The ping URL and schedule stay the same.`
      }
      onClose={onClose}
      dismissible={!pending}
      initialFocus="field"
    >
      {destinations.length === 0 ? null : (
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            void onSubmit(event);
          }}
        >
          <SelectField
            id={fieldId}
            label="Project"
            name="project_id"
            value={projectId}
            options={destinations.map((project) => ({ value: project.id, label: project.name }))}
            disabled={pending}
            error={fieldError}
            onChange={(value) => {
              setProjectId(value);
              setFieldError(undefined);
              setFormError(null);
            }}
          />
          {formError ? (
            <p role="alert" className="text-sm leading-6 text-text">
              {formError}
            </p>
          ) : null}
          <Button type="submit" className="w-full" pending={pending} pendingLabel="Transferring">
            Transfer
          </Button>
        </form>
      )}
    </Dialog>
  );
}

function MonitorActions({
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
  const router = useRouter();
  const notify = useToast();
  const [pending, setPending] = useState<MonitorAction | null>(null);
  const [cloneOpen, setCloneOpen] = useState(false);
  const [cloneSession, setCloneSession] = useState(0);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferSession, setTransferSession] = useState(0);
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
      <Button
        type="button"
        variant="secondary"
        disabled={busy || transferOpen}
        onClick={() => {
          setTransferSession((value) => value + 1);
          setTransferOpen(true);
        }}
      >
        Transfer to another project
      </Button>
      <TransferMonitorDialog
        key={transferSession}
        id={id}
        monitor={monitor}
        projects={projects}
        open={transferOpen}
        onMonitor={onMonitor}
        onClose={() => {
          setTransferOpen(false);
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
