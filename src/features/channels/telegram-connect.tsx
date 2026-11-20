"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button, buttonClass } from "@/components/ui/button";
import { Panel, PanelBody, PanelFooter } from "@/components/ui/data-card";
import { SelectField, TextField } from "@/components/ui/field";
import { FieldError, fieldLabelClass } from "@/components/ui/form-field";
import { Page, PageHeader } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/states";
import { connectTelegram, getTelegramPending } from "@/features/channels/api";
import { telegramChatTypeLabel, type TelegramPending } from "@/features/channels/types";
import { loginHrefFromLocation } from "@/features/auth/return-path";
import { listProjects } from "@/features/projects/api";
import type { Project } from "@/features/projects/types";
import { ApiError, isAbortError } from "@/lib/api";
import { applyApiError } from "@/lib/form-error";
import { messageOf } from "@/lib/use-client-resource";

const PAGE_TITLE = "Connect Telegram";
const PAGE_DESCRIPTION = "Add this chat as a channel.";

type PendingState =
  | { status: "loading" }
  | { status: "expired" }
  | { status: "error"; message: string }
  | { status: "ready"; data: TelegramPending };

type ProjectState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; projects: Project[] };

type FieldErrors = { name?: string; project_id?: string };

export function TelegramConnectFallback() {
  return (
    <Page>
      <PageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
      <ConnectSkeleton />
    </Page>
  );
}

export function TelegramConnect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("connect")?.trim() ?? "";
  const [attempt, setAttempt] = useState(0);
  const [seenToken, setSeenToken] = useState(token);
  const [state, setState] = useState<PendingState>({ status: "loading" });

  if (seenToken !== token) {
    setSeenToken(token);
    setState({ status: "loading" });
    setAttempt(0);
  }

  useEffect(() => {
    if (token === "") return;
    const controller = new AbortController();
    let active = true;
    getTelegramPending(token, controller.signal)
      .then((data) => {
        if (!active) return;
        setState({ status: "ready", data });
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace(loginHrefFromLocation());
          return;
        }
        if (error instanceof ApiError && error.status === 400) {
          setState({ status: "expired" });
          return;
        }
        setState({
          status: "error",
          message: messageOf(error, "Could not load this Telegram chat. Try again."),
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, router, token]);

  const pending: PendingState =
    token === "" ? { status: "expired" } : seenToken !== token ? { status: "loading" } : state;

  return (
    <Page>
      <PageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
      {pending.status === "loading" ? <ConnectSkeleton /> : null}
      {pending.status === "expired" ? <ExpiredLink /> : null}
      {pending.status === "error" ? (
        <ErrorState
          message={pending.message}
          onRetry={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}
        />
      ) : null}
      {pending.status === "ready" ? <ConnectForm token={token} pending={pending.data} /> : null}
    </Page>
  );
}

function ConnectSkeleton() {
  return (
    <div aria-busy="true" className="max-w-[640px] rounded-lg border border-border bg-surface">
      <p role="status" className="sr-only">
        Loading this Telegram chat
      </p>
      <div className="border-b border-border px-4 py-4 sm:px-5">
        <Skeleton className="h-6 w-48 max-w-full" />
        <Skeleton className="mt-2 h-4 w-28" />
      </div>
      <div className="flex flex-col gap-4 px-4 py-4 sm:px-5">
        <Skeleton className="h-11 w-full rounded-md sm:h-9" />
        <Skeleton className="h-11 w-full rounded-md sm:h-9" />
      </div>
    </div>
  );
}

function ExpiredLink() {
  return (
    <EmptyState
      title="This link has expired"
      description="Send /start to the bot again for a new link."
      action={
        <Link href="/channels" className={buttonClass("secondary")}>
          Back to channels
        </Link>
      }
    />
  );
}

function ConnectForm({ token, pending }: { token: string; pending: TelegramPending }) {
  const router = useRouter();
  const baseId = useId();
  const pendingRef = useRef(false);
  const [name, setName] = useState(() => pending.chat_title.slice(0, 200));
  const [projectId, setProjectId] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [projects, setProjects] = useState<ProjectState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    listProjects(controller.signal)
      .then((rows) => {
        if (!active) return;
        setProjects({ status: "ready", projects: rows });
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace(loginHrefFromLocation());
          return;
        }
        setProjects({
          status: "error",
          message: messageOf(error, "Could not load projects. Try again."),
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, router]);

  const rows = projects.status === "ready" ? projects.projects : [];
  const selectedId = rows.length === 1 ? rows[0].id : projectId;
  const title = pending.chat_title.trim();
  const heading = title || telegramChatTypeLabel(pending.chat_type);
  const nameId = `${baseId}-name`;
  const projectFieldId = `${baseId}-project`;

  function focusField(id: string) {
    document.getElementById(id)?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const trimmed = name.trim();
    const nextErrors: FieldErrors = {};
    if (!trimmed) nextErrors.name = "Enter a name.";
    else if (trimmed.length > 200) nextErrors.name = "Name must be between 1 and 200 characters.";
    if (!selectedId) nextErrors.project_id = "Choose a project.";
    setErrors(nextErrors);
    setFormError(null);
    if (nextErrors.name) {
      focusField(nameId);
      return;
    }
    if (nextErrors.project_id) {
      focusField(projectFieldId);
      return;
    }

    pendingRef.current = true;
    setSubmitting(true);
    try {
      await connectTelegram({ token, project_id: selectedId, name: trimmed });
      router.push("/channels");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace(loginHrefFromLocation());
        return;
      }
      const described = applyApiError(error, ["name", "project_id"]);
      setErrors(described.fields);
      setFormError(described.form);
      if (described.fields.name) focusField(nameId);
      else if (described.fields.project_id) focusField(projectFieldId);
      pendingRef.current = false;
      setSubmitting(false);
    }
  }

  const options =
    rows.length === 1
      ? rows.map((project) => ({ value: project.id, label: project.name }))
      : [
          { value: "", label: rows.length === 0 ? "No projects yet" : "Choose a project" },
          ...rows.map((project) => ({ value: project.id, label: project.name })),
        ];

  return (
    <Panel className="max-w-[640px]">
      <header className="border-b border-border px-4 py-4 sm:px-5">
        <h2 className="text-xl font-semibold break-words text-text">{heading}</h2>
        {title ? (
          <p className="mt-1 text-sm leading-6 text-text-muted">
            {telegramChatTypeLabel(pending.chat_type)}
          </p>
        ) : null}
      </header>
      <form
        noValidate
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
        <PanelBody className="flex flex-col gap-4">
          <TextField
            id={nameId}
            label="Name"
            name="name"
            value={name}
            required
            maxLength={200}
            autoComplete="off"
            disabled={submitting}
            error={errors.name}
            onChange={(value) => {
              setName(value);
              setErrors((current) => {
                if (!current.name) return current;
                const next = { ...current };
                delete next.name;
                return next;
              });
            }}
          />
          {projects.status === "loading" ? (
            <div aria-busy="true" className="flex flex-col gap-1.5">
              <p className={fieldLabelClass}>Project</p>
              <Skeleton className="h-11 w-full rounded-md sm:h-9" />
              <p role="status" className="sr-only">
                Loading projects
              </p>
            </div>
          ) : null}
          {projects.status === "error" ? (
            <div className="flex flex-col items-start gap-3">
              <FieldError id={`${baseId}-projects-error`} error={projects.message} />
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setProjects({ status: "loading" });
                  setAttempt((value) => value + 1);
                }}
              >
                Try again
              </Button>
            </div>
          ) : null}
          {projects.status === "ready" ? (
            <SelectField
              id={projectFieldId}
              label="Project"
              name="project_id"
              value={options.some((option) => option.value === selectedId) ? selectedId : ""}
              required
              disabled={submitting || rows.length === 0}
              error={errors.project_id}
              hint={rows.length === 0 ? "Create a project first." : undefined}
              options={options}
              onChange={(value) => {
                setProjectId(value);
                setErrors((current) => {
                  if (!current.project_id) return current;
                  const next = { ...current };
                  delete next.project_id;
                  return next;
                });
              }}
            />
          ) : null}
          <FieldError id={`${baseId}-form-error`} error={formError ?? undefined} />
        </PanelBody>
        {projects.status === "ready" ? (
          <PanelFooter>
            <Button
              type="submit"
              className="w-full sm:w-auto"
              pending={submitting}
              pendingLabel="Connecting"
            >
              Connect Telegram
            </Button>
          </PanelFooter>
        ) : null}
      </form>
    </Panel>
  );
}
