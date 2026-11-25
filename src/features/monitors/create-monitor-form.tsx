"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { fieldLabelClass } from "@/components/ui/form-field";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { notifyFormError, useToast } from "@/components/ui/toast";
import { cx } from "@/components/ui/cx";
import { applyApiError } from "@/lib/form-error";
import { useClientResource } from "@/lib/use-client-resource";
import { createMonitor } from "@/features/monitors/api";
import {
  MONITOR_FIELDS,
  validateMonitorForm,
  type MonitorField,
  type MonitorFieldErrors,
} from "@/features/monitors/validation";
import { listProjects } from "@/features/projects/api";
import type { Project } from "@/features/projects/types";

function fieldOrder(scheduleType: "interval" | "cron"): MonitorField[] {
  return scheduleType === "interval"
    ? ["name", "slug", "every", "unit", "grace", "tags", "project_id", "description"]
    : ["name", "slug", "expression", "timezone", "grace", "tags", "project_id", "description"];
}

const CRON_EXAMPLES = [
  { label: "every hour", expression: "0 * * * *" },
  { label: "every day at 06:00", expression: "0 6 * * *" },
  { label: "weekdays at 09:00", expression: "0 9 * * 1-5" },
  { label: "the first day of the month", expression: "0 0 1 * *" },
] as const;

export function CreateMonitorForm() {
  const { state, retry } = useClientResource("projects", listProjects);
  if (state.status === "loading") return <LoadingSkeleton label="Loading projects" rows={3} />;
  if (state.status === "error") return <ErrorState message={state.message} onRetry={retry} />;
  return <CreateMonitorFields projects={state.data} />;
}

function CreateMonitorFields({ projects }: { projects: Project[] }) {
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

  function fieldId(field: string) {
    return `${baseId}-${field}`;
  }

  useLayoutEffect(() => {
    document.getElementById(`${baseId}-name`)?.focus();
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
      setPending(false);
    };
  }, [baseId]);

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
    const firstInvalid = fieldOrder(scheduleType).find((field) => result.errors[field]);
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
      const first = fieldOrder(scheduleType).find((field) => described.fields[field]);
      if (first) document.getElementById(fieldId(first))?.focus();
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
      <ScheduleToggle
        cron={scheduleType === "cron"}
        disabled={pending}
        onChange={(cron) => setScheduleType(cron ? "cron" : "interval")}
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
        onChange={(value) => {
          setSlug(value);
          clearField("slug");
        }}
      />
      {scheduleType === "interval" ? (
        <div className="grid gap-4 sm:grid-cols-2">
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
            placeholder="30"
            error={fieldErrors.every}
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
            onChange={(value) => {
              setTimezone(value);
              clearField("timezone");
            }}
          />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id={fieldId("grace")}
          label="Grace period"
          name="grace"
          type="number"
          inputMode="numeric"
          min={0}
          max={10080}
          step={1}
          required
          value={graceMinutes}
          disabled={pending}
          placeholder="Minutes"
          error={fieldErrors.grace}
          onChange={(value) => {
            setGraceMinutes(value);
            clearField("grace");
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
          placeholder="nightly, postgres"
          error={fieldErrors.tags}
          onChange={(value) => {
            setTags(value);
            clearField("tags");
          }}
        />
      </div>
      <SelectField
        id={fieldId("project_id")}
        label="Project"
        name="project_id"
        value={projectId}
        required
        disabled={pending || projects.length === 0}
        error={fieldErrors.project_id}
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
      <TextAreaField
        id={fieldId("description")}
        label="Description"
        name="description"
        value={description}
        disabled={pending}
        maxLength={2000}
        rows={3}
        placeholder="Nightly dump of the primary database"
        error={fieldErrors.description}
        onChange={(value) => {
          setDescription(value);
          clearField("description");
        }}
      />
      <div className="sticky bottom-0 -mx-5 -mb-4 flex justify-end border-t border-border bg-surface px-5 py-4">
        <Button type="submit" pending={pending} pendingLabel="Creating monitor">
          Create monitor
        </Button>
      </div>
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

function ScheduleToggle({
  cron,
  disabled,
  onChange,
}: {
  cron: boolean;
  disabled: boolean;
  onChange: (cron: boolean) => void;
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <span className={fieldLabelClass}>Schedule</span>
      <button
        type="button"
        role="switch"
        aria-checked={cron}
        disabled={disabled}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
        onClick={() => onChange(!cron)}
      >
        <span className={cron ? "text-text" : "text-text-muted"}>Cron</span>
        <span
          aria-hidden="true"
          className={cx(
            "flex h-7 w-11 shrink-0 items-center rounded-full border px-0.5 transition-colors duration-150",
            cron ? "justify-end border-accent bg-accent" : "justify-start border-border bg-surface-muted",
          )}
        >
          <span className="size-5 shrink-0 rounded-full border border-border bg-surface" />
        </span>
      </button>
    </div>
  );
}
