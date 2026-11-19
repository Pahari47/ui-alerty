"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { fieldLabelClass } from "@/components/ui/form-field";
import { notifyFormError, useToast } from "@/components/ui/toast";
import { cx } from "@/components/ui/cx";
import { applyApiError } from "@/lib/form-error";
import { createMonitor } from "@/features/monitors/api";
import {
  DESCRIPTION_HINT,
  MONITOR_FIELDS,
  SLUG_HINT,
  validateMonitorForm,
  type MonitorField,
  type MonitorFieldErrors,
} from "@/features/monitors/validation";
import type { Project } from "@/features/projects/types";

const FIELD_ORDER: MonitorField[] = [
  "name",
  "every",
  "expression",
  "timezone",
  "grace",
  "tags",
  "project_id",
  "slug",
  "description",
];

const TAG_HINT =
  "Optional. Tags are stored lowercased and must match ^[a-z0-9]+(?:-[a-z0-9]+)*$, like nightly-backup. Separate tags with spaces or commas.";

const CRON_EXAMPLES = [
  { label: "every hour", expression: "0 * * * *" },
  { label: "every day at 06:00", expression: "0 6 * * *" },
  { label: "weekdays at 09:00", expression: "0 9 * * 1-5" },
  { label: "the first day of the month", expression: "0 0 1 * *" },
] as const;

export function CreateMonitorForm({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const notify = useToast();
  const baseId = useId();
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const [name, setName] = useState("");
  const [scheduleType, setScheduleType] = useState<"interval" | "cron">("interval");
  const [every, setEvery] = useState("30");
  const [unit, setUnit] = useState<"minutes" | "hours">("minutes");
  const [expression, setExpression] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [graceMinutes, setGraceMinutes] = useState("5");
  const [projectId, setProjectId] = useState(() => (projects.length === 1 ? projects[0].id : ""));
  const [slug, setSlug] = useState("");
  const [tags, setTags] = useState("");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState<MonitorFieldErrors>({});
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
      setPending(false);
    };
  }, []);

  function fieldId(field: string) {
    return `${baseId}-${field}`;
  }

  function clearField(field: MonitorField) {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;

    const result = validateMonitorForm({
      name,
      scheduleType,
      every,
      unit,
      expression,
      timezone,
      graceMinutes,
      projectId,
      slug,
      tags,
      description,
    });
    setFieldErrors(result.errors);
    const firstInvalid = FIELD_ORDER.find((field) => result.errors[field]);
    if (!result.body || firstInvalid) {
      if (firstInvalid) document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }

    pendingRef.current = true;
    setPending(true);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const monitor = await createMonitor(result.body);
      if (request !== requestRef.current) return;
      router.push(`/monitors/${monitor.ping_token}`);
    } catch (error) {
      if (request !== requestRef.current) return;
      const described = applyApiError(error, MONITOR_FIELDS, {
        grace_period_seconds: "grace",
      });
      setFieldErrors(described.fields);
      notifyFormError(notify, described.form, described.fields, "Could not create this monitor.");
      const first = FIELD_ORDER.find((field) => described.fields[field]);
      if (first) document.getElementById(fieldId(first))?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      className="mx-auto flex w-full max-w-[640px] flex-col gap-5"
      noValidate
      onSubmit={(event) => {
        void onSubmit(event);
      }}
    >
      <TextField
        id={fieldId("name")}
        label="Name"
        name="name"
        value={name}
        required
        maxLength={200}
        autoComplete="off"
        disabled={pending}
        placeholder="Nightly database backup"
        error={fieldErrors.name}
        onChange={(value) => {
          setName(value);
          clearField("name");
        }}
      />
      <fieldset className="flex flex-col gap-3" disabled={pending}>
        <legend className="text-xs font-medium tracking-wide text-text-muted uppercase">Schedule</legend>
        <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-surface-muted p-1">
          <ScheduleOption
            name={`${baseId}-schedule`}
            value="interval"
            checked={scheduleType === "interval"}
            label="Interval"
            onSelect={() => setScheduleType("interval")}
          />
          <ScheduleOption
            name={`${baseId}-schedule`}
            value="cron"
            checked={scheduleType === "cron"}
            label="Cron"
            onSelect={() => setScheduleType("cron")}
          />
        </div>
        {scheduleType === "interval" ? (
          <div className="grid gap-4">
            <TextField
              id={fieldId("every")}
              label="Every"
              name="every"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              value={every}
              disabled={pending}
              error={fieldErrors.every}
              hint="At least 1. Up to 30 days."
              onChange={(value) => {
                setEvery(value);
                clearField("every");
              }}
            />
            <SelectField
              id={fieldId("unit")}
              label="Unit"
              name="unit"
              value={unit}
              disabled={pending}
              error={fieldErrors.unit}
              options={[
                { value: "minutes", label: "Minutes" },
                { value: "hours", label: "Hours" },
              ]}
              onChange={(value) => {
                setUnit(value === "hours" ? "hours" : "minutes");
                clearField("unit");
              }}
            />
          </div>
        ) : (
          <div className="grid gap-4">
            <div className="grid gap-3">
              <TextField
                id={fieldId("expression")}
                label="Expression"
                name="expression"
                value={expression}
                required
                disabled={pending}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="0 9 * * 1-5"
                error={fieldErrors.expression}
                hint="Five cron fields, such as 0 9 * * 1-5."
                onChange={(value) => {
                  setExpression(value);
                  clearField("expression");
                }}
              />
              <CronExamples
                pending={pending}
                onSelect={(value) => {
                  setExpression(value);
                  clearField("expression");
                }}
              />
            </div>
            <TextField
              id={fieldId("timezone")}
              label="Timezone"
              name="timezone"
              value={timezone}
              required
              disabled={pending}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="America/New_York"
              error={fieldErrors.timezone}
              hint="IANA name, such as UTC or America/New_York."
              onChange={(value) => {
                setTimezone(value);
                clearField("timezone");
              }}
            />
          </div>
        )}
      </fieldset>
      <TextField
        id={fieldId("grace")}
        label="Grace period (minutes)"
        name="grace"
        type="number"
        inputMode="numeric"
        min={0}
        max={10080}
        step={1}
        required
        value={graceMinutes}
        disabled={pending}
        error={fieldErrors.grace}
        hint="0 through 10080 minutes (604800 seconds). Submitted as seconds."
        onChange={(value) => {
          setGraceMinutes(value);
          clearField("grace");
        }}
      />
      <div className="grid gap-4">
        <SelectField
          id={fieldId("project_id")}
          label="Project"
          name="project_id"
          value={projectId}
          required
          disabled={pending || projects.length === 0}
          error={fieldErrors.project_id}
          hint={
            projects.length === 0
              ? "Create a project first. Every monitor belongs to one."
              : "Every monitor belongs to a project."
          }
          options={
            projects.length === 1
              ? projects.map((project) => ({ value: project.id, label: project.name }))
              : [
                  { value: "", label: projects.length === 0 ? "No projects yet" : "Choose a project" },
                  ...projects.map((project) => ({ value: project.id, label: project.name })),
                ]
          }
          onChange={(value) => {
            setProjectId(value);
            clearField("project_id");
          }}
        />
        <TextField
          id={fieldId("slug")}
          label="Slug"
          name="slug"
          value={slug}
          disabled={pending}
          maxLength={100}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="nightly-backup"
          error={fieldErrors.slug}
          hint={SLUG_HINT}
          onChange={(value) => {
            setSlug(value);
            clearField("slug");
          }}
        />
        <TextField
          id={fieldId("tags")}
          label="Tags"
          name="tags"
          value={tags}
          disabled={pending}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="nightly-backup, postgres"
          error={fieldErrors.tags}
          hint={TAG_HINT}
          onChange={(value) => {
            setTags(value);
            clearField("tags");
          }}
        />
        <TextAreaField
          id={fieldId("description")}
          label="Description"
          name="description"
          value={description}
          disabled={pending}
          maxLength={2000}
          rows={4}
          error={fieldErrors.description}
          hint={DESCRIPTION_HINT}
          onChange={(value) => {
            setDescription(value);
            clearField("description");
          }}
        />
      </div>
      <Button type="submit" className="w-full" pending={pending} pendingLabel="Creating monitor">
        Create monitor
      </Button>
    </form>
  );
}

function CronExamples({
  pending,
  onSelect,
}: {
  pending: boolean;
  onSelect: (expression: string) => void;
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className={fieldLabelClass}>Examples</legend>
      <div className="grid gap-2">
        {CRON_EXAMPLES.map((example) => (
          <Button
            key={example.expression}
            type="button"
            variant="secondary"
            disabled={pending}
            className="w-full py-2"
            onClick={() => onSelect(example.expression)}
          >
            <span className="flex w-full min-w-0 items-center justify-between gap-3">
              <span className="min-w-0 text-left">{example.label}</span>
              <span className="shrink-0 font-mono text-xs font-normal text-text-muted">
                {example.expression}
              </span>
            </span>
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

function ScheduleOption({
  name,
  value,
  checked,
  label,
  onSelect,
}: {
  name: string;
  value: "interval" | "cron";
  checked: boolean;
  label: string;
  onSelect: () => void;
}) {
  return (
    <label
      className={cx(
        "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-sm font-medium text-text",
        checked ? "bg-surface" : "text-text-muted",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        className="size-4 accent-accent"
        onChange={onSelect}
      />
      {label}
    </label>
  );
}
