"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Copy, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { copyText } from "@/components/ui/copy-text";
import { cx } from "@/components/ui/cx";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog } from "@/components/ui/dialog";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { Page, PageHeader } from "@/components/ui/page";
import { IconButton } from "@/components/ui/icon-button";
import { StatBlock } from "@/components/ui/stat-block";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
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
  testMonitor,
  updateMonitor,
  type MonitorView,
} from "@/features/monitors/api";
import type { Channel } from "@/features/channels/types";
import { loginHrefFromLocation } from "@/features/auth/return-path";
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
  const viewEpoch = useRef(0);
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
      const epoch = viewEpoch.current;
      void loadMonitorView(id, next.signal)
        .then((data) => {
          if (!active || epoch !== viewEpoch.current) return;
          replace({ status: "ready", data });
        })
        .catch((error: unknown) => {
          if (!active || isAbortError(error)) return;
          if (error instanceof ApiError && error.status === 401) {
            routerRef.current.replace(loginHrefFromLocation());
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
            viewEpoch.current += 1;
            replace((current) => {
              if (current.status !== "ready" || !current.data.found) return current;
              return {
                status: "ready",
                data: { ...current.data, monitor },
              };
            });
          }}
          onView={(data) => {
            viewEpoch.current += 1;
            replace((current) => {
              if (current.status !== "ready") return current;
              return { status: "ready", data };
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
  onView,
}: {
  monitor: Monitor;
  pings: Ping[];
  incidents: MonitorIncidents;
  projects: Project[];
  channels: Channel[];
  onMonitor: (monitor: Monitor) => void;
  onView: (data: MonitorView) => void;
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
          <PingGuide monitor={monitor} onMonitor={onMonitor} onView={onView} />
          <KeywordFilteringForm id={id} monitor={monitor} onMonitor={onMonitor} />
          <MonitorChannels id={id} monitor={monitor} channels={channels} onMonitor={onMonitor} />
          <MonitorActions id={id} monitor={monitor} projects={projects} onMonitor={onMonitor} />
        </div>
        <div className="flex min-w-0 flex-col gap-8">
          <section className="flex min-w-0 flex-col gap-5">
            <div>
              <h2 className="text-xl font-semibold text-text">Incidents</h2>
              <p className="mt-1 text-sm leading-6 text-text-muted">
                Each row is a period this monitor was down.
              </p>
            </div>
            <DowntimeSummary current={incidents.current_month} previous={incidents.previous_month} />
            <div className="border-t border-border pt-5">
              {incidents.incidents.length === 0 ? (
                <p className="text-sm text-text">No incidents. A missed ping will show up here.</p>
              ) : (
                <div
                  role="region"
                  aria-label="Incidents"
                  tabIndex={0}
                  className="h-80 min-w-0 overflow-y-auto"
                >
                  <IncidentTimeline incidents={incidents.incidents} />
                </div>
              )}
            </div>
          </section>
          <section className="flex min-w-0 flex-col gap-4">
            <h2 className="text-xl font-semibold text-text">Ping history</h2>
            {pings.length === 0 ? (
              <p className="text-sm text-text">No pings yet.</p>
            ) : (
              <div
                role="region"
                aria-label="Ping history"
                tabIndex={0}
                className="h-80 min-w-0 overflow-y-auto"
              >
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
              </div>
            )}
          </section>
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
  monitor,
  onMonitor,
  onView,
}: {
  monitor: Monitor;
  onMonitor: (monitor: Monitor) => void;
  onView: (data: MonitorView) => void;
}) {
  const notify = useToast();
  const router = useRouter();
  const noteId = useId();
  const [mode, setMode] = useState<PingMode>("uuid");
  const [example, setExample] = useState<ExampleId>("shell");
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const mountedRef = useRef(true);
  const address = pingAddress(monitor, mode);
  const snippet = exampleSnippet(example, monitor, address.copyable ? address.text : monitor.ping_url);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function onTest() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    try {
      const updated = await testMonitor(monitor.id);
      notify?.("Test ping sent");
      if (!mountedRef.current) return;
      try {
        const data = await loadMonitorView(monitor.id);
        if (!mountedRef.current) return;
        onView(data);
      } catch (error) {
        if (!mountedRef.current) return;
        onMonitor(updated);
        if (error instanceof ApiError && error.status === 401) {
          router.replace(loginHrefFromLocation());
          return;
        }
        notify?.error(messageOf(error, "Could not refresh this monitor."));
      }
    } catch (error) {
      if (!mountedRef.current) return;
      notify?.error(messageOf(error, "Could not send a test ping. Try again."));
    } finally {
      pendingRef.current = false;
      if (mountedRef.current) setPending(false);
    }
  }

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-text">Ping Guide</h2>
        <UrlModeToggle mode={mode} onChange={setMode} />
      </div>
      <UrlRow text={address.text} copyable={address.copyable} />
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          <p className="max-w-full text-sm leading-6 text-text">
            Check in by sending an HTTP request.
          </p>
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <Link
              href="/docs/pinging-api"
              className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline decoration-1 underline-offset-[3px] transition-colors duration-150 hover:text-accent-hover"
            >
              Pinging API
            </Link>
            <Button
              type="button"
              variant="secondary"
              pending={pending}
              pendingLabel="Sending ping"
              aria-describedby={noteId}
              onClick={() => {
                void onTest();
              }}
            >
              Test ping
            </Button>
          </div>
        </div>
        <p id={noteId} className="max-w-[65ch] text-sm leading-6 text-text-muted">
          Records a success ping. A down monitor recovers.
        </p>
      </div>
      <ExampleSwitcher example={example} code={snippet.code} note={snippet.note} onChange={setExample} />
    </section>
  );
}

function ExampleSwitcher({
  example,
  code,
  note,
  onChange,
}: {
  example: ExampleId;
  code: string;
  note?: string;
  onChange: (example: ExampleId) => void;
}) {
  const notify = useToast();
  const listRef = useRef<HTMLDivElement>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const copied = copiedCode === code;

  useEffect(() => {
    if (copiedCode === null) return;
    const timer = window.setTimeout(() => setCopiedCode(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedCode]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLButtonElement>(`[data-example="${example}"]`)
      ?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [example]);

  function step(direction: -1 | 1) {
    const index = EXAMPLES.findIndex((item) => item.id === example);
    const next = (index + direction + EXAMPLES.length) % EXAMPLES.length;
    onChange(EXAMPLES[next].id);
  }

  async function onCopy() {
    try {
      await copyText(code);
      setCopiedCode(code);
    } catch {
      setCopiedCode(null);
      notify?.error("Could not copy. Select the text and copy it manually.");
    }
  }

  return (
    <figure className="min-w-0">
      <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-surface text-text [--example-bg:var(--color-surface)] dark:border-transparent dark:bg-code-bg dark:text-code-text dark:[--example-bg:var(--color-code-bg)]">
        <div className="flex items-end gap-1 bg-surface-muted px-1 pt-1 dark:bg-white/[0.06]">
          <button
            type="button"
            className="mb-1 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors duration-150 hover:bg-bg hover:text-text dark:text-code-text/70 dark:hover:bg-white/10 dark:hover:text-code-text"
            aria-label="Previous example"
            onClick={() => step(-1)}
          >
            <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </button>
          <div
            ref={listRef}
            role="tablist"
            aria-label="Example"
            className="flex min-w-0 flex-1 items-end gap-3 overflow-x-auto px-3"
            onKeyDown={(event) => {
              const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
              const backward = event.key === "ArrowLeft" || event.key === "ArrowUp";
              if (!forward && !backward && event.key !== "Home" && event.key !== "End") return;
              event.preventDefault();
              const index = EXAMPLES.findIndex((item) => item.id === example);
              const last = EXAMPLES.length - 1;
              const nextIndex = forward
                ? (index + 1) % EXAMPLES.length
                : backward
                  ? (index - 1 + EXAMPLES.length) % EXAMPLES.length
                  : event.key === "Home"
                    ? 0
                    : last;
              const next = EXAMPLES[nextIndex].id;
              onChange(next);
              event.currentTarget.querySelector<HTMLButtonElement>(`[data-example="${next}"]`)?.focus();
            }}
          >
            {EXAMPLES.map((item) => {
              const selected = item.id === example;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  data-example={item.id}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  className={cx(
                    "min-h-11 shrink-0 cursor-pointer px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 sm:min-h-9",
                    selected
                      ? "relative z-10 -mb-px rounded-t-2xl bg-surface text-text before:pointer-events-none before:absolute before:bottom-0 before:-left-3 before:size-3 before:content-[''] before:bg-[radial-gradient(circle_at_0_0,transparent_12px,var(--example-bg)_13px)] after:pointer-events-none after:absolute after:bottom-0 after:-right-3 after:size-3 after:content-[''] after:bg-[radial-gradient(circle_at_100%_0,transparent_12px,var(--example-bg)_13px)] dark:bg-code-bg dark:text-code-text"
                      : "text-text-muted hover:text-text dark:text-code-text/60 dark:hover:text-code-text",
                  )}
                  onClick={() => onChange(item.id)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="mb-1 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors duration-150 hover:bg-bg hover:text-text dark:text-code-text/70 dark:hover:bg-white/10 dark:hover:text-code-text"
            aria-label="Next example"
            onClick={() => step(1)}
          >
            <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="mb-1 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-text transition-colors duration-150 hover:bg-bg dark:text-code-text/80 dark:hover:bg-white/10 dark:hover:text-code-text"
            aria-label={copied ? "Copied example" : "Copy code"}
            onClick={() => {
              void onCopy();
            }}
          >
            {copied ? (
              <Check aria-hidden="true" className="size-4" strokeWidth={1.75} />
            ) : (
              <Copy aria-hidden="true" className="size-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
        <pre className="max-w-full overflow-x-auto px-4 py-3 font-mono text-[13px] leading-6">
          <code>{code}</code>
        </pre>
      </div>
      {note ? <p className="mt-2 max-w-[65ch] text-sm leading-6 text-text-muted">{note}</p> : null}
      {copied ? (
        <p role="status" className="sr-only">
          Copied
        </p>
      ) : null}
    </figure>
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
  if (monitor.slug_ping_url) return { text: monitor.slug_ping_url, copyable: true };
  return { text: `${pingBase(monitor.ping_url)}/{pingkey}/${monitor.slug}`, copyable: true };
}

function pingBase(pingUrl: string): string {
  const slash = pingUrl.lastIndexOf("/");
  return slash === -1 ? pingUrl : pingUrl.slice(0, slash);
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

function exampleSnippet(example: ExampleId, monitor: Monitor, url: string): { code: string; note?: string } {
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

function PingBody({ body }: { body: string | null }) {
  if (!body) return null;
  return (
    <pre className="mt-3 max-h-48 max-w-full min-w-0 overflow-auto rounded-lg border border-border bg-surface px-3 py-2 font-mono text-[13px] leading-6 break-words whitespace-pre-wrap text-text dark:border-transparent dark:bg-code-bg dark:text-code-text">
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
