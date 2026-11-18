"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ChevronRight, Circle, FolderMinus, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeRow } from "@/components/ui/code-row";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cx } from "@/components/ui/cx";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Toolbar } from "@/components/ui/toolbar";
import { TextField } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { Page, PageHeader } from "@/components/ui/page";
import { StatusBadge, StatusIndicator } from "@/components/ui/status-indicator";
import { ErrorState, FormAlert, LoadingSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { applyApiError } from "@/lib/form-error";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import { deleteMonitor, listMonitors, updateMonitor } from "@/features/monitors/api";
import { runningStatusLabel } from "@/features/monitors/format";
import type { Monitor } from "@/features/monitors/types";
import {
  createProject,
  deleteProject,
  listProjects,
  renameProject,
} from "@/features/projects/api";
import type { Project } from "@/features/projects/types";

const projectDownHint =
  "A project is down when any of its monitors is down. With no monitors, it is empty.";

type ProjectPageData = {
  projects: Project[];
  monitors: Monitor[];
};

async function loadProjectPage(signal: AbortSignal): Promise<ProjectPageData> {
  const [projects, monitors] = await Promise.all([listProjects(signal), listMonitors(signal)]);
  return { projects, monitors };
}

export function ProjectList() {
  const { state, replace, retry } = useClientResource(loadProjectPage);
  const [createOpen, setCreateOpen] = useState(false);
  const notify = useToast();

  function save(project: Project) {
    replace((current) => {
      if (current.status !== "ready") return current;
      const next = current.data.projects.filter((item) => item.id !== project.id);
      next.push(project);
      next.sort((left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id));
      return { status: "ready", data: { ...current.data, projects: next } };
    });
  }

  function remove(id: string) {
    replace((current) => {
      if (current.status !== "ready") return current;
      return {
        status: "ready",
        data: {
          ...current.data,
          projects: current.data.projects.filter((item) => item.id !== id),
        },
      };
    });
  }

  function saveMonitor(monitor: Monitor) {
    replace((current) => {
      if (current.status !== "ready") return current;
      return {
        status: "ready",
        data: {
          ...current.data,
          monitors: current.data.monitors.map((item) => (item.id === monitor.id ? monitor : item)),
        },
      };
    });
  }

  function removeMonitor(id: string) {
    replace((current) => {
      if (current.status !== "ready") return current;
      return {
        status: "ready",
        data: {
          ...current.data,
          monitors: current.data.monitors.filter((item) => item.id !== id),
        },
      };
    });
  }

  const ready = state.status === "ready";

  return (
    <Page>
      <PageHeader
        title="Projects"
        description="Group monitors under a client name. A project is optional."
        actions={
          ready ? (
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Create project
            </Button>
          ) : null
        }
      />
      {state.status === "loading" ? <LoadingSkeleton label="Loading projects" /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {ready ? (
        <ProjectListReady
          projects={state.data.projects}
          monitors={state.data.monitors}
          createOpen={createOpen}
          onCreateOpen={() => setCreateOpen(true)}
          onCreateClose={() => setCreateOpen(false)}
          onSave={save}
          onDelete={remove}
          onMonitor={saveMonitor}
          onMonitorDelete={removeMonitor}
          onCreated={() => {
            notify?.("Project created");
          }}
        />
      ) : null}
    </Page>
  );
}

function ProjectListReady({
  projects,
  monitors,
  createOpen,
  onCreateOpen,
  onCreateClose,
  onSave,
  onDelete,
  onMonitor,
  onMonitorDelete,
  onCreated,
}: {
  projects: Project[];
  monitors: Monitor[];
  createOpen: boolean;
  onCreateOpen: () => void;
  onCreateClose: () => void;
  onSave: (project: Project) => void;
  onDelete: (id: string) => void;
  onMonitor: (monitor: Monitor) => void;
  onMonitorDelete: (id: string) => void;
  onCreated: () => void;
}) {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const showSearch = projects.length > 5;
  const needle = query.trim().toLowerCase();
  const visible =
    !showSearch || needle.length === 0
      ? projects
      : projects.filter((project) => project.name.toLowerCase().includes(needle));

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Create a project when a client needs its own badge and monitor group."
          action={
            <Button type="button" onClick={onCreateOpen}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Create project
            </Button>
          }
        />
      ) : (
        <>
          {showSearch ? (
            <Toolbar
              searchId={searchId}
              search={query}
              searchPlaceholder="Project name"
              onSearch={setQuery}
              onClear={needle.length > 0 ? () => setQuery("") : undefined}
            />
          ) : null}
          {visible.length === 0 ? (
            <EmptyState
              title="No matching projects"
              description={`Nothing matches “${query.trim()}”. Clear the search to see every project.`}
              action={
                <Button type="button" variant="secondary" onClick={() => setQuery("")}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <TooltipProvider delayDuration={300}>
              <ul className="overflow-hidden rounded-lg border border-border bg-surface">
                {visible.map((project, index) => (
                  <ProjectRow
                    key={project.id}
                    project={project}
                    divided={index > 0}
                    projectMonitors={monitors.filter((monitor) => monitor.project_id === project.id)}
                    onSave={onSave}
                    onDelete={onDelete}
                    onMonitor={onMonitor}
                    onMonitorDelete={onMonitorDelete}
                  />
                ))}
              </ul>
            </TooltipProvider>
          )}
        </>
      )}
      <Dialog
        open={createOpen}
        title="Create a project"
        description="A client name. Projects are optional."
        onClose={onCreateClose}
        initialFocus="field"
      >
        <CreateProjectForm
          onCreated={(project) => {
            onSave(project);
            onCreated();
            onCreateClose();
          }}
        />
      </Dialog>
    </div>
  );
}

function CreateProjectForm({ onCreated }: { onCreated: (project: Project) => void }) {
  const baseId = useId();
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
      setPending(false);
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setFieldError("Enter a name.");
      setError(null);
      document.getElementById(`${baseId}-name`)?.focus();
      return;
    }
    if (trimmed.length > 200) {
      setFieldError("Name must be between 1 and 200 characters.");
      setError(null);
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setError(null);
    setFieldError(undefined);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const project = await createProject(trimmed);
      if (request !== requestRef.current) return;
      setName("");
      onCreated(project);
      pendingRef.current = false;
      setPending(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["name"]);
      setFieldError(described.fields.name);
      setError(described.form);
      if (described.fields.name) document.getElementById(`${baseId}-name`)?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        void onSubmit(event);
      }}
    >
      <FormAlert message={error} />
      <TextField
        id={`${baseId}-name`}
        label="Name"
        name="name"
        value={name}
        required
        maxLength={200}
        autoComplete="off"
        disabled={pending}
        placeholder="Northwind"
        error={fieldError}
        hint="A client name. Projects are optional."
        onChange={(value) => {
          setName(value);
          setFieldError(undefined);
        }}
      />
      <Button type="submit" className="w-full" pending={pending} pendingLabel="Creating project">
        Create project
      </Button>
    </form>
  );
}

function ProjectStatus({ down, monitorCount }: { down: boolean; monitorCount: number }) {
  if (monitorCount === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-pending">
        <Circle aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
        Empty
      </span>
    );
  }

  if (!down) return <StatusBadge tone="up">Up</StatusBadge>;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} aria-label="Down" className="inline-flex cursor-help rounded-sm">
          <StatusBadge tone="down">Down</StatusBadge>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs bg-text text-surface">
        <span className="text-left whitespace-normal">{projectDownHint}</span>
      </TooltipContent>
    </Tooltip>
  );
}

function ProjectRow({
  project,
  divided,
  projectMonitors,
  onSave,
  onDelete,
  onMonitor,
  onMonitorDelete,
}: {
  project: Project;
  divided: boolean;
  projectMonitors: Monitor[];
  onSave: (project: Project) => void;
  onDelete: (id: string) => void;
  onMonitor: (monitor: Monitor) => void;
  onMonitorDelete: (id: string) => void;
}) {
  const baseId = useId();
  const monitorsId = useId();
  const pendingRef = useRef(false);
  const [open, setOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [name, setName] = useState(project.name);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "delete" | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const monitorCount = projectMonitors.length;
  const countLabel = monitorCount === 1 ? "1 monitor" : `${monitorCount} monitors`;
  const down = projectMonitors.some((monitor) => monitor.status === "down");

  useLayoutEffect(() => {
    return () => {
      pendingRef.current = false;
    };
  }, []);

  function openRename() {
    setName(project.name);
    setFieldError(undefined);
    setError(null);
    setRenameOpen(true);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setFieldError("Enter a name.");
      setError(null);
      document.getElementById(`${baseId}-name`)?.focus();
      return;
    }
    if (trimmed.length > 200) {
      setFieldError("Name must be between 1 and 200 characters.");
      setError(null);
      return;
    }
    if (trimmed === project.name) {
      setFieldError(undefined);
      setError(null);
      setRenameOpen(false);
      return;
    }

    pendingRef.current = true;
    setPending("save");
    setError(null);
    try {
      const updated = await renameProject(project.id, trimmed);
      setName(updated.name);
      onSave(updated);
      setFieldError(undefined);
      setRenameOpen(false);
    } catch (caught) {
      const described = applyApiError(caught, ["name"]);
      setFieldError(described.fields.name);
      setError(described.form ?? messageOf(caught, "Could not rename this project."));
    } finally {
      pendingRef.current = false;
      setPending(null);
    }
  }

  async function onConfirmDelete() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("delete");
    setError(null);
    try {
      await deleteProject(project.id);
      onDelete(project.id);
    } catch (caught) {
      setError(messageOf(caught, "Could not delete this project. Try again."));
      setDeleteOpen(false);
      pendingRef.current = false;
      setPending(null);
    }
  }

  const busy = pending !== null;

  return (
    <li className={divided ? "border-t border-border" : undefined}>
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
            <button
              type="button"
              className="inline-flex min-h-11 max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-md py-1 text-left sm:min-h-9"
              aria-expanded={open}
              aria-controls={monitorsId}
              onClick={() => setOpen((value) => !value)}
            >
              <ChevronRight
                aria-hidden="true"
                className={cx(
                  "size-4 shrink-0 text-text-muted motion-safe:transition-transform motion-safe:duration-150",
                  open && "rotate-90",
                )}
                strokeWidth={1.75}
              />
              <span className="min-w-0 text-base font-medium break-words text-text">{project.name}</span>
            </button>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <ProjectStatus down={down} monitorCount={monitorCount} />
              <span className="text-sm text-text-muted tabular-nums">{countLabel}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <IconButton label={`Rename ${project.name}`} disabled={busy} onClick={openRename}>
              <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </IconButton>
            <IconButton
              label={`Delete ${project.name}`}
              className="text-destructive"
              disabled={busy}
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 aria-hidden="true" className="size-4 text-destructive" strokeWidth={1.75} />
            </IconButton>
          </div>
        </div>
        {error && !renameOpen ? <FormAlert message={error} /> : null}
        <CodeRow label="Badge" code={project.badge_url} appearance="light" />
        <div className="flex min-w-0 flex-col gap-2">
          <CodeRow label="Ping key" code={project.ping_key} appearance="light" />
          <p className="text-sm leading-6 text-text-muted">
            A job can ping /ping/{"{ping key}"}/{"{slug}"}.
          </p>
        </div>
      </div>
      <div
        id={monitorsId}
        role="region"
        aria-label={project.name}
        hidden={!open}
        className={open ? "border-t border-border bg-surface-muted" : "hidden"}
      >
        {projectMonitors.length === 0 ? (
          <p className="px-4 py-3 text-sm text-text-muted">No monitors in this project.</p>
        ) : (
          <ul>
            {projectMonitors.map((monitor, index) => (
              <ProjectMonitorRow
                key={monitor.id}
                monitor={monitor}
                divided={index > 0}
                projectName={project.name}
                onMonitor={onMonitor}
                onMonitorDelete={onMonitorDelete}
              />
            ))}
          </ul>
        )}
      </div>
      <ConfirmDialog
        open={deleteOpen}
        title={`Delete ${project.name}?`}
        description="Monitors in this project become ungrouped."
        confirmLabel="Delete project"
        pendingLabel="Deleting"
        pending={pending === "delete"}
        onConfirm={() => {
          void onConfirmDelete();
        }}
        onClose={() => {
          if (pending !== "delete") setDeleteOpen(false);
        }}
      />
      <Dialog
        open={renameOpen}
        title={`Rename ${project.name}`}
        onClose={() => {
          if (!busy) setRenameOpen(false);
        }}
        dismissible={pending !== "save"}
        initialFocus="field"
      >
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            void onSubmit(event);
          }}
        >
          <FormAlert message={error} />
          <TextField
            id={`${baseId}-name`}
            label="Name"
            name="name"
            value={name}
            required
            maxLength={200}
            autoComplete="off"
            disabled={busy}
            error={fieldError}
            onChange={(value) => {
              setName(value);
              setFieldError(undefined);
            }}
          />
          <Button type="submit" className="w-full" pending={pending === "save"} pendingLabel="Saving">
            Save name
          </Button>
        </form>
      </Dialog>
    </li>
  );
}

function ProjectMonitorRow({
  monitor,
  divided,
  projectName,
  onMonitor,
  onMonitorDelete,
}: {
  monitor: Monitor;
  divided: boolean;
  projectName: string;
  onMonitor: (monitor: Monitor) => void;
  onMonitorDelete: (id: string) => void;
}) {
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const [pending, setPending] = useState<"remove" | "delete" | null>(null);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = runningStatusLabel(monitor.status, monitor.running);
  const busy = pending !== null;

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  async function onConfirmRemove() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("remove");
    setError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateMonitor(monitor.id, { project_id: null });
      if (request !== requestRef.current) return;
      onMonitor(updated);
      setRemoveOpen(false);
      pendingRef.current = false;
      setPending(null);
    } catch (caught) {
      if (request !== requestRef.current) return;
      setError(messageOf(caught, "Could not remove this monitor from the project. Try again."));
      setRemoveOpen(false);
      pendingRef.current = false;
      setPending(null);
    }
  }

  async function onConfirmDelete() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("delete");
    setError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      await deleteMonitor(monitor.id);
      if (request !== requestRef.current) return;
      onMonitorDelete(monitor.id);
      setDeleteOpen(false);
      pendingRef.current = false;
      setPending(null);
    } catch (caught) {
      if (request !== requestRef.current) return;
      setError(messageOf(caught, "Could not delete this monitor. Try again."));
      setDeleteOpen(false);
      pendingRef.current = false;
      setPending(null);
    }
  }

  return (
    <li className={cx("px-4 py-3", divided && "border-t border-border")}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Link
            href={`/monitors/${monitor.id}`}
            className="min-w-0 text-sm font-medium break-words text-text underline-offset-2 hover:underline"
          >
            {monitor.name}
          </Link>
          <StatusIndicator tone={monitor.status}>{label}</StatusIndicator>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <IconButton
            label={`Remove ${monitor.name} from ${projectName}`}
            disabled={busy}
            onClick={() => {
              setError(null);
              setRemoveOpen(true);
            }}
          >
            <FolderMinus aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </IconButton>
          <IconButton
            label={`Delete ${monitor.name}`}
            className="text-destructive"
            disabled={busy}
            onClick={() => {
              setError(null);
              setDeleteOpen(true);
            }}
          >
            <Trash2 aria-hidden="true" className="size-4 text-destructive" strokeWidth={1.75} />
          </IconButton>
        </div>
      </div>
      {error ? (
        <div className="pt-2">
          <FormAlert message={error} />
        </div>
      ) : null}
      <ConfirmDialog
        open={removeOpen}
        title={`Remove ${monitor.name} from ${projectName}?`}
        description="The monitor stays, ungrouped."
        confirmLabel="Remove from project"
        pendingLabel="Removing"
        pending={pending === "remove"}
        onConfirm={() => {
          void onConfirmRemove();
        }}
        onClose={() => {
          if (pending !== "remove") setRemoveOpen(false);
        }}
      />
      <ConfirmDialog
        open={deleteOpen}
        title="Delete this monitor? Its ping URL will stop working."
        confirmLabel="Delete monitor"
        pendingLabel="Deleting"
        pending={pending === "delete"}
        onConfirm={() => {
          void onConfirmDelete();
        }}
        onClose={() => {
          if (pending !== "delete") setDeleteOpen(false);
        }}
      />
    </li>
  );
}
