"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { DataCard } from "@/components/ui/data-card";
import { SectionHeader } from "@/components/ui/page";
import { ErrorState, FormAlert, LoadingSkeleton } from "@/components/ui/states";
import { useSession } from "@/features/auth/dashboard-providers";
import { getWorkspace, updateWorkspaceReminder } from "@/features/reports/api";
import {
  REMINDER_CADENCES,
  type ReminderCadence,
  type Workspace,
} from "@/features/reports/types";
import { applyApiError } from "@/lib/form-error";
import { useClientResource } from "@/lib/use-client-resource";

const DOWN_REMINDER_NOTE =
  "An email to the workspace owner's account address while a monitor is down. It lists each monitor that is still down. The down alert and the recovery alert stay on the monitor's channels.";

const REMINDER_LABELS: Record<ReminderCadence, string> = {
  off: "Off",
  hourly: "Hourly",
  daily: "Daily",
};

export function DownReminder() {
  const session = useSession();
  if (session?.workspace.role !== "owner") return null;
  return <DownReminderSection />;
}

function DownReminderSection() {
  const noteId = useId();
  const { state, replace, retry } = useClientResource(getWorkspace);

  return (
    <section id="down-reminder" className="scroll-mt-20">
      <SectionHeader
        title="Down reminder"
        description={DOWN_REMINDER_NOTE}
        descriptionId={noteId}
      />
      <div className="mt-4">
        {state.status === "loading" ? (
          <LoadingSkeleton label="Loading down reminder" rows={1} />
        ) : null}
        {state.status === "error" ? (
          <ErrorState message={state.message} onRetry={retry} />
        ) : null}
        {state.status === "ready" ? (
          <DownReminderChoices
            noteId={noteId}
            workspace={state.data}
            onWorkspace={(workspace) => {
              replace({ status: "ready", data: workspace });
            }}
          />
        ) : null}
      </div>
    </section>
  );
}

function DownReminderChoices({
  noteId,
  workspace,
  onWorkspace,
}: {
  noteId: string;
  workspace: Workspace;
  onWorkspace: (workspace: Workspace) => void;
}) {
  const errorId = useId();
  const radioName = useId();
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState<ReminderCadence | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const selected = draft ?? workspace.reminder;
  const describedBy = fieldError ? `${noteId} ${errorId}` : noteId;

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  async function save(next: ReminderCadence) {
    if (pendingRef.current) return;
    const previous = draft ?? workspace.reminder;
    if (next === previous) return;
    pendingRef.current = true;
    setDraft(next);
    setPending(true);
    setFieldError(null);
    setFormError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateWorkspaceReminder(next);
      if (request !== requestRef.current) return;
      onWorkspace(updated);
      setDraft(null);
      pendingRef.current = false;
      setPending(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["reminder"]);
      setFieldError(described.fields.reminder ?? null);
      setFormError(described.form);
      setDraft(null);
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <DataCard className="px-4 py-4 sm:px-5">
      <fieldset
        aria-describedby={describedBy}
        aria-invalid={fieldError ? true : undefined}
        aria-busy={pending || undefined}
        disabled={pending}
        className="flex min-w-0 flex-col gap-3 border-0 p-0"
      >
        <legend className="sr-only">Down reminder</legend>
        <div className="flex flex-col">
          {REMINDER_CADENCES.map((value) => (
            <label
              key={value}
              className="inline-flex min-h-11 items-center gap-3 text-sm font-medium text-text"
            >
              <input
                type="radio"
                name={radioName}
                value={value}
                checked={selected === value}
                disabled={pending}
                aria-describedby={describedBy}
                className="size-4 accent-accent disabled:cursor-not-allowed"
                onChange={() => {
                  void save(value);
                }}
              />
              {REMINDER_LABELS[value]}
            </label>
          ))}
        </div>
        {fieldError ? (
          <p id={errorId} role="alert" className="text-sm font-medium text-text">
            {fieldError}
          </p>
        ) : null}
        <FormAlert message={formError} />
        {pending ? (
          <p role="status" className="sr-only">
            Saving down reminder
          </p>
        ) : null}
      </fieldset>
    </DataCard>
  );
}
