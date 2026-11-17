"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel, PanelBody, PanelFooter, PanelHeader } from "@/components/ui/data-card";
import { ErrorState, FormAlert, LoadingSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/dashboard-providers";
import { getWorkspace, updateWorkspaceReport } from "@/features/reports/api";
import {
  REPORT_CADENCES,
  type ReportCadence,
  type Workspace,
} from "@/features/reports/types";
import { applyApiError } from "@/lib/form-error";
import { useClientResource } from "@/lib/use-client-resource";

const EMAIL_REPORT_NOTE =
  "One email to the workspace owner's account address. Monitors are grouped by project. This is not a monitor alert.";

const REPORT_LABELS: Record<ReportCadence, string> = {
  off: "Off",
  weekly: "Weekly",
  monthly: "Monthly",
};

export function EmailReport() {
  const session = useSession();
  if (session?.workspace.role !== "owner") return null;
  return <EmailReportSection />;
}

function EmailReportSection() {
  const noteId = useId();
  const { state, replace, retry } = useClientResource(getWorkspace);

  return (
    <div>
      {state.status === "loading" ? <LoadingSkeleton label="Loading email report" rows={1} /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? (
        <EmailReportChoices
          noteId={noteId}
          workspace={state.data}
          onWorkspace={(workspace) => {
            replace({ status: "ready", data: workspace });
          }}
        />
      ) : null}
    </div>
  );
}

function EmailReportChoices({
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
  const [draft, setDraft] = useState<ReportCadence | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const selected = draft ?? workspace.report;
  const dirty = selected !== workspace.report;
  const describedBy = fieldError ? `${noteId} ${errorId}` : noteId;

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  async function save() {
    if (pendingRef.current || !dirty) return;
    pendingRef.current = true;
    setPending(true);
    setFieldError(null);
    setFormError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateWorkspaceReport(selected);
      if (request !== requestRef.current) return;
      onWorkspace(updated);
      setDraft(null);
      notify?.("Email report saved");
      pendingRef.current = false;
      setPending(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["report"]);
      setFieldError(described.fields.report ?? null);
      setFormError(described.form ?? "Could not save the email report. Try again.");
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <Panel>
      <PanelHeader title="Email report" />
      <PanelBody>
      <fieldset
        aria-describedby={describedBy}
        aria-invalid={fieldError ? true : undefined}
        aria-busy={pending || undefined}
        disabled={pending}
        className="flex min-w-0 flex-col gap-3 border-0 p-0"
      >
        <legend className="sr-only">Email report</legend>
        <p id={noteId} className="max-w-[65ch] text-sm leading-6 text-text-muted">
          {EMAIL_REPORT_NOTE}
        </p>
        <div className="flex flex-col">
          {REPORT_CADENCES.map((value) => (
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
                  setDraft(value);
                  setFieldError(null);
                  setFormError(null);
                }}
              />
              {REPORT_LABELS[value]}
            </label>
          ))}
        </div>
        {fieldError ? (
          <p id={errorId} role="alert" className="text-sm font-medium text-text">
            {fieldError}
          </p>
        ) : null}
        <FormAlert message={formError} />
      </fieldset>
      </PanelBody>
      <PanelFooter>
        <Button
          type="button"
          disabled={!dirty}
          pending={pending}
          pendingLabel="Saving email report"
          onClick={() => {
            void save();
          }}
        >
          Save email report
        </Button>
      </PanelFooter>
    </Panel>
  );
}
