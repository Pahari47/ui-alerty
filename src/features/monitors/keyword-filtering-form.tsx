"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { CheckboxField, TextAreaField } from "@/components/ui/field";
import { fieldLabelClass, FieldError } from "@/components/ui/form-field";
import { IconButton } from "@/components/ui/icon-button";
import { notifyFormError, useToast } from "@/components/ui/toast";
import { updateMonitor } from "@/features/monitors/api";
import type { KeywordNoMatch, Monitor } from "@/features/monitors/types";
import {
  KEYWORD_FIELDS,
  KEYWORD_FILTERING_NOTE,
  readKeywordFilters,
  type KeywordField,
  type KeywordFilterInput,
} from "@/features/monitors/validation";
import { applyApiError } from "@/lib/form-error";

const NO_MATCH_OPTIONS: ReadonlyArray<{ value: KeywordNoMatch; label: string }> = [
  { value: "failure", label: "Failure" },
  { value: "ignore", label: "Ignore" },
];

const FIELD_ORDER: readonly KeywordField[] = KEYWORD_FIELDS;

const LIST_LINES: ReadonlyArray<{ field: "failure_keywords" | "success_keywords" | "start_keywords"; label: string }> = [
  { field: "failure_keywords", label: "Failure" },
  { field: "success_keywords", label: "Success" },
  { field: "start_keywords", label: "Start" },
];

export function KeywordFilteringForm({
  id,
  monitor,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  onMonitor: (monitor: Monitor) => void;
}) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);

  function openDialog() {
    setSession((value) => value + 1);
    setOpen(true);
  }

  return (
    <>
      {monitor.keyword_filtering ? (
        <FilteringSummary monitor={monitor} onEdit={openDialog} />
      ) : (
        <Button type="button" variant="secondary" className="self-start" onClick={openDialog}>
          Filtering rules
        </Button>
      )}
      <KeywordFilteringDialog
        key={session}
        id={id}
        monitor={monitor}
        open={open}
        onClose={() => setOpen(false)}
        onMonitor={(updated) => {
          onMonitor(updated);
          setOpen(false);
        }}
      />
    </>
  );
}

function FilteringSummary({ monitor, onEdit }: { monitor: Monitor; onEdit: () => void }) {
  const lists = LIST_LINES.flatMap((line) => {
    const value = monitor[line.field].trim();
    return value ? [{ label: line.label, value }] : [];
  });

  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-surface px-4 py-4 sm:px-5">
      <div className="min-w-0 flex-1 text-sm leading-6 text-text">
        <p>Filtering is on.</p>
        {lists.map((line) => (
          <p key={line.label} className="break-words">
            <span className="text-text-muted">{line.label}: </span>
            {line.value}
          </p>
        ))}
        <p>
          {monitor.keyword_no_match === "failure"
            ? "A body that matches nothing is a failure."
            : "A body that matches nothing is ignored."}
        </p>
      </div>
      <IconButton label="Edit filtering rules" className="border border-border bg-surface sm:size-9" onClick={onEdit}>
        <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </IconButton>
    </div>
  );
}

function KeywordFilteringDialog({
  id,
  monitor,
  open,
  onClose,
  onMonitor,
}: {
  id: string;
  monitor: Monitor;
  open: boolean;
  onClose: () => void;
  onMonitor: (monitor: Monitor) => void;
}) {
  const filteringId = useId();
  const failureId = useId();
  const successId = useId();
  const startId = useId();
  const noMatchName = useId();
  const noMatchErrorId = useId();
  const notify = useToast();
  const saved = keywordInput(monitor);
  const [draft, setDraft] = useState<KeywordFilterInput | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<KeywordField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const value = draft ?? saved;
  const dirty = !sameKeywords(value, saved);
  const fieldIds: Record<KeywordField, string> = {
    keyword_filtering: filteringId,
    failure_keywords: failureId,
    success_keywords: successId,
    start_keywords: startId,
    keyword_no_match: `${noMatchName}-${value.keyword_no_match}`,
  };

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
    };
  }, []);

  function edit(patch: Partial<KeywordFilterInput>, field: KeywordField) {
    setDraft({ ...value, ...patch });
    setFormError(null);
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current || !dirty) return;
    const read = readKeywordFilters(value);
    if (!read.body) {
      setFieldErrors(read.errors);
      setFormError(null);
      focusKeywordField(read.errors, fieldIds);
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setFieldErrors({});
    setFormError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateMonitor(id, read.body);
      if (request !== requestRef.current) return;
      notify?.("Keyword filtering saved");
      pendingRef.current = false;
      setPending(false);
      onMonitor(updated);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, KEYWORD_FIELDS);
      const errors = keywordFieldErrors(described.fields);
      setFieldErrors(errors);
      setFormError(
        described.form ?? (Object.keys(errors).length > 0 ? null : "Could not save keyword filtering."),
      );
      focusKeywordField(errors, fieldIds);
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      title="Filtering rules"
      description={KEYWORD_FILTERING_NOTE}
      onClose={onClose}
      dismissible={!pending}
      initialFocus="field"
    >
      <form
        className="flex flex-col gap-4"
        noValidate
        aria-busy={pending || undefined}
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
        <CheckboxField
          id={filteringId}
          label="On"
          checked={value.keyword_filtering}
          disabled={pending}
          error={fieldErrors.keyword_filtering}
          onChange={(next) => {
            edit({ keyword_filtering: next }, "keyword_filtering");
          }}
        />
        <TextAreaField
          id={failureId}
          label="Failure keywords"
          name="failure_keywords"
          value={value.failure_keywords}
          disabled={pending}
          maxLength={2000}
          rows={2}
          spellCheck={false}
          error={fieldErrors.failure_keywords}
          onChange={(next) => {
            edit({ failure_keywords: next }, "failure_keywords");
          }}
        />
        <TextAreaField
          id={successId}
          label="Success keywords"
          name="success_keywords"
          value={value.success_keywords}
          disabled={pending}
          maxLength={2000}
          rows={2}
          spellCheck={false}
          error={fieldErrors.success_keywords}
          onChange={(next) => {
            edit({ success_keywords: next }, "success_keywords");
          }}
        />
        <TextAreaField
          id={startId}
          label="Start keywords"
          name="start_keywords"
          value={value.start_keywords}
          disabled={pending}
          maxLength={2000}
          rows={2}
          spellCheck={false}
          error={fieldErrors.start_keywords}
          onChange={(next) => {
            edit({ start_keywords: next }, "start_keywords");
          }}
        />
        <fieldset
          disabled={pending}
          aria-invalid={fieldErrors.keyword_no_match ? true : undefined}
          aria-describedby={fieldErrors.keyword_no_match ? noMatchErrorId : undefined}
          className="flex min-w-0 flex-col gap-1.5 border-0 p-0"
        >
          <legend className={fieldLabelClass}>When the body matches nothing</legend>
          <div className="flex flex-col">
            {NO_MATCH_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="inline-flex min-h-11 items-center gap-3 text-sm font-medium text-text"
              >
                <input
                  id={`${noMatchName}-${option.value}`}
                  type="radio"
                  name={noMatchName}
                  value={option.value}
                  checked={value.keyword_no_match === option.value}
                  disabled={pending}
                  aria-describedby={fieldErrors.keyword_no_match ? noMatchErrorId : undefined}
                  className="size-4 accent-accent disabled:cursor-not-allowed"
                  onChange={() => {
                    edit({ keyword_no_match: option.value }, "keyword_no_match");
                  }}
                />
                {option.label}
              </label>
            ))}
          </div>
          <FieldError id={noMatchErrorId} error={fieldErrors.keyword_no_match} />
        </fieldset>
        <OnlyPostSetting id={id} monitor={monitor} onMonitor={onMonitor} />
        {formError ? (
          <p role="alert" className="text-sm leading-6 text-text">
            {formError}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!dirty} pending={pending} pendingLabel="Saving keyword filtering">
            Save keyword filtering
          </Button>
          <Button type="button" variant="secondary" disabled={pending} onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Dialog>
  );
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
  const fieldId = useId();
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
    <div className="border-t border-border pt-4" aria-busy={pending || undefined}>
      <CheckboxField
        id={fieldId}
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

function keywordInput(monitor: Monitor): KeywordFilterInput {
  return {
    keyword_filtering: monitor.keyword_filtering,
    failure_keywords: monitor.failure_keywords,
    success_keywords: monitor.success_keywords,
    start_keywords: monitor.start_keywords,
    keyword_no_match: monitor.keyword_no_match,
  };
}

function sameKeywords(left: KeywordFilterInput, right: KeywordFilterInput): boolean {
  return (
    left.keyword_filtering === right.keyword_filtering &&
    left.failure_keywords === right.failure_keywords &&
    left.success_keywords === right.success_keywords &&
    left.start_keywords === right.start_keywords &&
    left.keyword_no_match === right.keyword_no_match
  );
}

function keywordFieldErrors(fields: Record<string, string>): Partial<Record<KeywordField, string>> {
  const errors: Partial<Record<KeywordField, string>> = {};
  for (const field of KEYWORD_FIELDS) {
    const message = fields[field];
    if (message) errors[field] = message;
  }
  return errors;
}

function focusKeywordField(
  errors: Partial<Record<KeywordField, string>>,
  ids: Record<KeywordField, string>,
) {
  for (const field of FIELD_ORDER) {
    if (!errors[field]) continue;
    document.getElementById(ids[field])?.focus();
    return;
  }
}
