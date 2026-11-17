"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterField, TextField } from "@/components/ui/field";
import { Page, PageHeader } from "@/components/ui/page";
import { ErrorState, FormAlert, LoadingSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { applyApiError } from "@/lib/form-error";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import { listMonitors } from "@/features/monitors/api";
import { CopySnippet } from "@/features/monitors/copy-snippet";
import type { Monitor } from "@/features/monitors/types";
import {
  createProject,
  deleteProject,
  listProjects,
  renameProject,
} from "@/features/projects/api";
import type { Project } from "@/features/projects/types";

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

  const ready = state.status === "ready";

  return (
    <Page>
      <PageHeader
        title="Projects"
        description="Group monitors under a client name. A project is optional."
        actions={
          ready ? (
            <Button type="button" onClick={() => setCreateOpen(true)}>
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
  onCreated,
}: {
  projects: Project[];
  monitors: Monitor[];
  createOpen: boolean;
  onCreateOpen: () => void;
  onCreateClose: () => void;
  onSave: (project: Project) => void;
  onDelete: (id: string) => void;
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
          description="A project is a client name, and it is optional. Monitors can stay ungrouped."
          action={
            <Button type="button" onClick={onCreateOpen}>
              Create project
            </Button>
          }
        />
      ) : (
        <>
          <p className="text-sm leading-6 text-text">
            The project badge is down when any monitor in the project is down.
          </p>
          {showSearch ? (
            <FilterField
              id={searchId}
              label="Search"
              value={query}
              placeholder="Project name"
              onChange={setQuery}
            />
          ) : null}
          {visible.length === 0 ? (
            <p className="text-sm text-text">No projects match &ldquo;{query.trim()}&rdquo;.</p>
          ) : (
            <ul className="overflow-hidden rounded-lg border border-border bg-surface">
              {visible.map((project, index) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  divided={index > 0}
                  monitorCount={monitors.filter((monitor) => monitor.project_id === project.id).length}
                  onSave={onSave}
                  onDelete={onDelete}
                />
              ))}
            </ul>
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

function ProjectRow({
  project,
  divided,
  monitorCount,
  onSave,
  onDelete,
}: {
  project: Project;
  divided: boolean;
  monitorCount: number;
  onSave: (project: Project) => void;
  onDelete: (id: string) => void;
}) {
  const baseId = useId();
  const pendingRef = useRef(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [name, setName] = useState(project.name);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "delete" | null>(null);
  const countLabel = monitorCount === 1 ? "1 monitor" : `${monitorCount} monitors`;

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
      setError(messageOf(caught, "Could not delete this project."));
      pendingRef.current = false;
      setPending(null);
    }
  }

  const busy = pending !== null;

  return (
    <li className={divided ? "border-t border-border" : undefined}>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-sm font-medium break-words text-text">{project.name}</h2>
            <p className="mt-1 text-xs text-text-muted tabular-nums">{countLabel}</p>
          </div>
          <div className="flex flex-col gap-2">
            {error && !renameOpen ? <FormAlert message={error} /> : null}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" disabled={busy} onClick={openRename}>
                Rename
              </Button>
              <ConfirmAction
                label="Delete"
                question={`Delete ${project.name}? Monitors in this project become ungrouped.`}
                confirmLabel="Delete project"
                pendingLabel="Deleting"
                pending={pending === "delete"}
                disabled={busy && pending !== "delete"}
                onConfirm={() => {
                  void onConfirmDelete();
                }}
              />
            </div>
          </div>
        </div>
        <CopySnippet label="Badge" code={project.badge_url} compact />
      </div>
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
