"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SelectField, TextField } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/states";
import { primaryButtonClass } from "@/features/auth/classes";
import { applyApiError } from "@/lib/form-error";
import { createMonitor } from "@/features/monitors/api";
import {
  MONITOR_FIELDS,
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
];

const TAG_HINT =
  "Optional. Tags are stored lowercased and must match ^[a-z0-9]+(?:-[a-z0-9]+)*$, like nightly-backup. Separate tags with spaces or commas.";

export function CreateMonitorForm({ projects }: { projects: Project[] }) {
  const router = useRouter();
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
  const [projectId, setProjectId] = useState("");
  const [tags, setTags] = useState("");
  const [fieldErrors, setFieldErrors] = useState<MonitorFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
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
      tags,
    });
    setFieldErrors(result.errors);
    setFormError(null);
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
      router.push(`/monitors/${monitor.id}`);
    } catch (error) {
      if (request !== requestRef.current) return;
      const described = applyApiError(error, MONITOR_FIELDS, {
        grace_period_seconds: "grace",
      });
      setFieldErrors(described.fields);
      setFormError(described.form);
      const first = FIELD_ORDER.find((field) => described.fields[field]);
      if (first) document.getElementById(fieldId(first))?.focus();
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
        Create a monitor
      </h3>
      <FormAlert message={formError} />
      <TextField
        id={fieldId("name")}
        label="Name"
        name="name"
        value={name}
        required
        maxLength={200}
        autoComplete="off"
        disabled={pending}
        error={fieldErrors.name}
        onChange={(value) => {
          setName(value);
          clearField("name");
        }}
      />
      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-bold text-ink">Schedule</legend>
        <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
          <label className="inline-flex min-h-11 items-center gap-2 text-base text-ink">
            <input
              type="radio"
              name={`${baseId}-schedule`}
              value="interval"
              checked={scheduleType === "interval"}
              disabled={pending}
              className="size-4 accent-blaze"
              onChange={() => setScheduleType("interval")}
            />
            Interval
          </label>
          <label className="inline-flex min-h-11 items-center gap-2 text-base text-ink">
            <input
              type="radio"
              name={`${baseId}-schedule`}
              value="cron"
              checked={scheduleType === "cron"}
              disabled={pending}
              className="size-4 accent-blaze"
              onChange={() => setScheduleType("cron")}
            />
            Cron
          </label>
        </div>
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
      <SelectField
        id={fieldId("project_id")}
        label="Project"
        name="project_id"
        value={projectId}
        disabled={pending}
        error={fieldErrors.project_id}
        hint="Optional. Leave this as No project to keep the monitor ungrouped."
        options={[
          { value: "", label: "No project" },
          ...projects.map((project) => ({ value: project.id, label: project.name })),
        ]}
        onChange={(value) => {
          setProjectId(value);
          clearField("project_id");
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
        error={fieldErrors.tags}
        hint={TAG_HINT}
        onChange={(value) => {
          setTags(value);
          clearField("tags");
        }}
      />
      <button type="submit" className={primaryButtonClass} disabled={pending} aria-busy={pending}>
        {pending ? "Creating monitor" : "Create monitor"}
      </button>
    </form>
  );
}
