"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { notifyFormError, useToast } from "@/components/ui/toast";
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
    <section className="flex min-w-0 flex-col gap-4">
      <h2 className="text-xl font-semibold text-text">Down reminder</h2>
      {state.status === "loading" ? <LoadingSkeleton label="Loading down reminder" rows={1} /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? (
        <DownReminderChoices
          noteId={noteId}
          workspace={state.data}
          onWorkspace={(workspace) => {
            replace({ status: "ready", data: workspace });
          }}
        />
      ) : null}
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
  const notify = useToast();
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState<ReminderCadence | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const requestRef = useRef(0);
  const selected = draft ?? workspace.reminder;
  const describedBy = fieldError ? `${noteId} ${errorId}` : noteId;

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  async function save(value: ReminderCadence) {
    setDraft(value);
    setFieldError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    if (value === workspace.reminder) {
      setDraft(null);
      setPending(false);
      return;
    }
    setPending(true);
    try {
      const updated = await updateWorkspaceReminder(value);
      if (request !== requestRef.current) return;
      onWorkspace(updated);
      setDraft(null);
      notify?.("Down reminder saved");
    } catch (caught) {
      if (request !== requestRef.current) return;
      setDraft(null);
      const described = applyApiError(caught, ["reminder"]);
      setFieldError(described.fields.reminder ?? null);
      notifyFormError(
        notify,
        described.form,
        described.fields,
        "Could not save the down reminder. Try again.",
      );
    } finally {
      if (request !== requestRef.current) return;
      setPending(false);
    }
  }

  return (
    <>
      <fieldset
        aria-describedby={describedBy}
        aria-invalid={fieldError ? true : undefined}
        aria-busy={pending || undefined}
        className="flex min-w-0 flex-col gap-3 border-0 p-0"
      >
        <legend className="sr-only">Down reminder</legend>
        <p id={noteId} className="max-w-[65ch] text-sm leading-6 text-text-muted">
          {DOWN_REMINDER_NOTE}
        </p>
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
                aria-describedby={describedBy}
                className="size-4 accent-accent"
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
      </fieldset>
    </>
  );
}
