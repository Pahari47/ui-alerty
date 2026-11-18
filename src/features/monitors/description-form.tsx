"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Panel, PanelBody, PanelFooter } from "@/components/ui/data-card";
import { TextAreaField } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { updateMonitor } from "@/features/monitors/api";
import type { Monitor } from "@/features/monitors/types";
import { DESCRIPTION_HINT, readDescription } from "@/features/monitors/validation";
import { applyApiError } from "@/lib/form-error";

export function MonitorDescriptionForm({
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
  const saved = monitor.description ?? "";
  const [draft, setDraft] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const value = draft ?? saved;
  const read = readDescription(value);
  const stored = readDescription(saved);
  const savedValue = "error" in stored ? monitor.description : stored.description;
  const dirty = "error" in read || read.description !== savedValue;

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current || !dirty) return;
    if ("error" in read) {
      setFieldError(read.error);
      setFormError(null);
      document.getElementById(fieldId)?.focus();
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setFieldError(null);
    setFormError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateMonitor(id, { description: read.description });
      if (request !== requestRef.current) return;
      onMonitor(updated);
      setDraft(null);
      notify?.("Description saved");
      pendingRef.current = false;
      setPending(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["description"]);
      setFieldError(described.fields.description ?? null);
      setFormError(described.form);
      if (described.fields.description) document.getElementById(fieldId)?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <Panel>
      <form
        noValidate
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
        <PanelBody className="flex flex-col gap-4">
          <TextAreaField
            id={fieldId}
            label="Description"
            name="description"
            value={value}
            disabled={pending}
            maxLength={2000}
            rows={4}
            error={fieldError ?? undefined}
            hint={DESCRIPTION_HINT}
            onChange={(next) => {
              setDraft(next);
              setFieldError(null);
              setFormError(null);
            }}
          />
          <FormAlert message={formError} />
        </PanelBody>
        <PanelFooter>
          <Button
            type="submit"
            disabled={!dirty}
            pending={pending}
            pendingLabel="Saving description"
          >
            Save description
          </Button>
        </PanelFooter>
      </form>
    </Panel>
  );
}
