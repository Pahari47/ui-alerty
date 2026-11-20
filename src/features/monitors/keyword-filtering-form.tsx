"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/form-field";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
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
  { value: "ignore", label: "Ignore the ping" },
  { value: "failure", label: "Classify the ping as failure" },
];

const KEYWORD_ROWS: ReadonlyArray<{
  field: "start_keywords" | "success_keywords" | "failure_keywords";
  label: string;
}> = [
  { field: "start_keywords", label: "Start keywords" },
  { field: "success_keywords", label: "Success keywords" },
  { field: "failure_keywords", label: "Failure keywords" },
];

type RulesDraft = KeywordFilterInput & { only_post: boolean };

const FIELD_ORDER: readonly KeywordField[] = KEYWORD_FIELDS;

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
  const lists = KEYWORD_ROWS.flatMap((line) => {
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
        {monitor.only_post ? <p>Only POST requests count.</p> : null}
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
  const methodName = useId();
  const noMatchName = useId();
  const noMatchLabelId = useId();
  const noMatchErrorId = useId();
  const methodErrorId = useId();
  const notify = useToast();
  const saved = rulesInput(monitor);
  const [draft, setDraft] = useState<RulesDraft | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<KeywordField, string>>>({});
  const [methodError, setMethodError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const value = draft ?? saved;
  const dirty = !sameRules(value, saved);
  const listsOpen = value.keyword_filtering;
  const rowIds = {
    failure_keywords: failureId,
    success_keywords: successId,
    start_keywords: startId,
  } as const;
  const fieldIds: Record<KeywordField, string> = {
    keyword_filtering: filteringId,
    ...rowIds,
    keyword_no_match: `${noMatchName}-${value.keyword_no_match}`,
  };

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
    };
  }, []);

  function edit(patch: Partial<RulesDraft>, field?: KeywordField) {
    setDraft({ ...value, ...patch });
    setFormError(null);
    if (patch.only_post !== undefined) setMethodError(null);
    if (!field) return;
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
    setMethodError(null);
    setFormError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateMonitor(id, { ...read.body, only_post: value.only_post });
      if (request !== requestRef.current) return;
      notify?.("Filtering rules saved");
      pendingRef.current = false;
      setPending(false);
      onMonitor(updated);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, [...KEYWORD_FIELDS, "only_post"]);
      const errors = keywordFieldErrors(described.fields);
      setFieldErrors(errors);
      setMethodError(described.fields.only_post ?? null);
      setFormError(
        described.form ??
          (Object.keys(errors).length > 0 || described.fields.only_post
            ? null
            : "Could not save filtering rules."),
      );
      if (described.fields.only_post) {
        document.getElementById(`${methodName}-${value.only_post ? "post" : "any"}`)?.focus();
      } else {
        focusKeywordField(errors, fieldIds);
      }
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      title="Filtering rules"
      onClose={onClose}
      dismissible={!pending}
      initialFocus="field"
    >
      <form
        className="flex flex-col"
        noValidate
        aria-busy={pending || undefined}
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
        <section className="flex flex-col gap-3">
          <div>
            <h3 className="text-sm font-semibold text-text">Allowed methods</h3>
            <p className="mt-1 text-sm leading-5 text-text-muted">Accept a ping when the request method is</p>
          </div>
          <fieldset
            disabled={pending}
            aria-describedby={methodError ? methodErrorId : undefined}
            className="flex flex-col border-0 p-0"
          >
            <legend className="sr-only">Allowed methods</legend>
            <label className="inline-flex min-h-11 items-center gap-3 text-sm text-text">
              <input
                id={`${methodName}-any`}
                type="radio"
                name={methodName}
                checked={!value.only_post}
                className="size-4 accent-accent disabled:cursor-not-allowed"
                onChange={() => edit({ only_post: false })}
              />
              HEAD, GET, POST, PUT
            </label>
            <label className="inline-flex min-h-11 items-start gap-3 py-2.5 text-sm text-text">
              <input
                id={`${methodName}-post`}
                type="radio"
                name={methodName}
                checked={value.only_post}
                className="mt-0.5 size-4 accent-accent disabled:cursor-not-allowed"
                onChange={() => edit({ only_post: true })}
              />
              <span>
                Only POST
                <span className="mt-0.5 block leading-5 text-text-muted">
                  Stops chat and email previews from checking the job in.
                </span>
              </span>
            </label>
            <FieldError id={methodErrorId} error={methodError ?? undefined} />
          </fieldset>
        </section>

        <section className="mt-5 flex flex-col gap-4 border-t border-border pt-5">
          <div>
            <h3 className="text-sm font-semibold text-text">Content filtering</h3>
            <p className="mt-1 max-w-[65ch] text-sm leading-5 text-text-muted">
              Classify a ping as start, success, or failure by matching keywords in
            </p>
          </div>
          <label htmlFor={filteringId} className="inline-flex min-h-11 items-center gap-3 text-sm text-text">
            <input
              id={filteringId}
              type="checkbox"
              checked={value.keyword_filtering}
              disabled={pending}
              aria-invalid={fieldErrors.keyword_filtering ? true : undefined}
              aria-describedby={fieldErrors.keyword_filtering ? `${filteringId}-error` : undefined}
              className="size-4 accent-accent disabled:cursor-not-allowed"
              onChange={(event) => edit({ keyword_filtering: event.target.checked }, "keyword_filtering")}
            />
            Request body
          </label>
          <FieldError id={`${filteringId}-error`} error={fieldErrors.keyword_filtering} />

          <div className="flex flex-col gap-3">
            {KEYWORD_ROWS.map((row) => (
              <KeywordRow
                key={row.field}
                id={rowIds[row.field]}
                label={row.label}
                name={row.field}
                value={value[row.field]}
                disabled={pending || !listsOpen}
                error={fieldErrors[row.field]}
                onChange={(next) => edit({ [row.field]: next }, row.field)}
              />
            ))}
            <p className="text-sm leading-5 text-text-muted sm:pl-[10.5rem]">{KEYWORD_FILTERING_NOTE}</p>
          </div>

          <div className="grid gap-2 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-4">
            <p id={noMatchLabelId} className="text-sm font-semibold text-text sm:pt-2.5 sm:text-right">
              If no keywords match
            </p>
            <fieldset
              disabled={pending || !listsOpen}
              aria-labelledby={noMatchLabelId}
              aria-invalid={fieldErrors.keyword_no_match ? true : undefined}
              aria-describedby={fieldErrors.keyword_no_match ? noMatchErrorId : undefined}
              className="flex min-w-0 flex-col border-0 p-0"
            >
              {NO_MATCH_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="inline-flex min-h-11 items-center gap-3 text-sm text-text"
                >
                  <input
                    id={`${noMatchName}-${option.value}`}
                    type="radio"
                    name={noMatchName}
                    value={option.value}
                    checked={value.keyword_no_match === option.value}
                    className="size-4 accent-accent disabled:cursor-not-allowed"
                    onChange={() => edit({ keyword_no_match: option.value }, "keyword_no_match")}
                  />
                  {option.label}
                </label>
              ))}
              <FieldError id={noMatchErrorId} error={fieldErrors.keyword_no_match} />
            </fieldset>
          </div>
        </section>

        {formError ? (
          <p role="alert" className="mt-4 text-sm leading-6 text-text">
            {formError}
          </p>
        ) : null}
        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="secondary" disabled={pending} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!dirty} pending={pending} pendingLabel="Saving filtering rules">
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function KeywordRow({
  id,
  label,
  name,
  value,
  disabled,
  error,
  onChange,
}: {
  id: string;
  label: string;
  name: string;
  value: string;
  disabled: boolean;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-center sm:gap-4">
      <label htmlFor={id} className="text-sm font-semibold text-text sm:text-right">
        {label}
      </label>
      <Input
        id={id}
        name={name}
        value={value}
        disabled={disabled}
        maxLength={2000}
        spellCheck={false}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? (
        <div className="sm:col-start-2">
          <FieldError id={`${id}-error`} error={error} />
        </div>
      ) : null}
    </div>
  );
}

function rulesInput(monitor: Monitor): RulesDraft {
  return {
    keyword_filtering: monitor.keyword_filtering,
    failure_keywords: monitor.failure_keywords,
    success_keywords: monitor.success_keywords,
    start_keywords: monitor.start_keywords,
    keyword_no_match: monitor.keyword_no_match,
    only_post: monitor.only_post,
  };
}

function sameRules(left: RulesDraft, right: RulesDraft): boolean {
  return (
    left.keyword_filtering === right.keyword_filtering &&
    left.failure_keywords === right.failure_keywords &&
    left.success_keywords === right.success_keywords &&
    left.start_keywords === right.start_keywords &&
    left.keyword_no_match === right.keyword_no_match &&
    left.only_post === right.only_post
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
