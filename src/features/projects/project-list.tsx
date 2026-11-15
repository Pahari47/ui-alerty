"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { TextField } from "@/components/ui/field";
import { ErrorNote, FormAlert, LoadingNote, PageSection } from "@/components/ui/states";
import { primaryButtonClass, secondaryButtonClass } from "@/features/auth/classes";
import { applyApiError } from "@/lib/form-error";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import {
  createProject,
  deleteProject,
  listProjects,
  renameProject,
} from "@/features/projects/api";
import type { Project } from "@/features/projects/types";

export function ProjectList() {
  const { state, replace, retry } = useClientResource(listProjects);

  function save(project: Project) {
    replace((current) => {
      if (current.status !== "ready") return current;
      const next = current.data.filter((item) => item.id !== project.id);
      next.push(project);
      next.sort((left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id));
      return { status: "ready", data: next };
    });
  }

  function remove(id: string) {
    replace((current) => {
      if (current.status !== "ready") return current;
      return { status: "ready", data: current.data.filter((item) => item.id !== id) };
    });
  }

  return (
    <PageSection title="Projects">
      {state.status === "loading" ? <LoadingNote label="Loading projects" /> : null}
      {state.status === "error" ? <ErrorNote message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? (
        <div className="flex min-w-0 flex-col gap-8">
          {state.data.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink/25 px-6 py-10">
              <h3 className="text-xl font-semibold text-ink">No projects yet</h3>
              <p className="mt-3 max-w-md text-base leading-6 text-ink/80">
                A project is a client name, and it is optional. Monitors can stay ungrouped.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {state.data.map((project) => (
                <ProjectRow key={project.id} project={project} onSave={save} onDelete={remove} />
              ))}
            </ul>
          )}
          <CreateProjectForm onCreated={save} />
        </div>
      ) : null}
    </PageSection>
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
      className="flex max-w-xl flex-col gap-4 rounded-2xl border border-ink/15 p-5 sm:p-6"
      aria-labelledby={`${baseId}-title`}
      noValidate
      onSubmit={(event) => {
        void onSubmit(event);
      }}
    >
      <h3 id={`${baseId}-title`} className="text-lg font-semibold text-ink">
        Create a project
      </h3>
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
        error={fieldError}
        hint="A client name. Projects are optional."
        onChange={(value) => {
          setName(value);
          setFieldError(undefined);
        }}
      />
      <button type="submit" className={primaryButtonClass} disabled={pending} aria-busy={pending}>
        {pending ? "Creating project" : "Create project"}
      </button>
    </form>
  );
}

function ProjectRow({
  project,
  onSave,
  onDelete,
}: {
  project: Project;
  onSave: (project: Project) => void;
  onDelete: (id: string) => void;
}) {
  const baseId = useId();
  const pendingRef = useRef(false);
  const [name, setName] = useState(project.name);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "delete" | null>(null);

  useLayoutEffect(() => {
    return () => {
      pendingRef.current = false;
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
    if (trimmed === project.name) {
      setFieldError(undefined);
      setError(null);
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
    <li className="rounded-2xl border border-ink/15 p-4 sm:p-5">
      <form
        className="flex max-w-xl flex-col gap-4"
        aria-labelledby={`${baseId}-title`}
        noValidate
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
        <h3 id={`${baseId}-title`} className="break-words text-lg font-semibold text-ink">
          {project.name}
        </h3>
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
        <button
          type="submit"
          className={`${secondaryButtonClass} w-full sm:w-auto`}
          disabled={busy}
          aria-busy={pending === "save"}
        >
          {pending === "save" ? "Saving" : "Save name"}
        </button>
      </form>
      <div className="mt-4">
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
    </li>
  );
}
