"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { ErrorNote, FormAlert, LoadingNote, PageSection } from "@/components/ui/states";
import { primaryButtonClass, secondaryButtonClass } from "@/features/auth/classes";
import { applyApiError } from "@/lib/form-error";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import {
  createChannel,
  deleteChannel,
  listChannels,
  testChannel,
  updateChannel,
} from "@/features/channels/api";
import { ChannelFields } from "@/features/channels/channel-fields";
import type { Channel } from "@/features/channels/types";
import {
  CHANNEL_FIELDS,
  channelTypeLabel,
  draftFromChannel,
  emptyChannelDraft,
  validateChannelDraft,
  type ChannelDraft,
  type ChannelField,
  type ChannelFieldErrors,
} from "@/features/channels/validation";

const FIELD_ORDER: ChannelField[] = [
  "name",
  "type",
  "to",
  "webhook_url",
  "bot_token",
  "chat_id",
  "url",
  "secret",
];

export function ChannelList() {
  const { state, replace, retry } = useClientResource(listChannels);

  function upsert(channel: Channel) {
    replace((current) => {
      if (current.status !== "ready") return current;
      const next = [...current.data];
      const index = next.findIndex((item) => item.id === channel.id);
      if (index === -1) next.push(channel);
      else next[index] = channel;
      return { status: "ready", data: next };
    });
  }

  function remove(id: string) {
    replace((current) => {
      if (current.status !== "ready") return current;
      return { status: "ready", data: current.data.filter((item) => item.id !== id) };
    });
  }

  return (
    <PageSection title="Channels">
      {state.status === "loading" ? <LoadingNote label="Loading channels" /> : null}
      {state.status === "error" ? <ErrorNote message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? (
        <div className="flex min-w-0 flex-col gap-8">
          <p className="max-w-2xl text-base leading-6 text-ink">
            Every enabled channel receives a down alert and a recovery alert.
          </p>
          {state.data.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink/25 px-6 py-10">
              <h3 className="text-xl font-semibold text-ink">No channels yet</h3>
              <p className="mt-3 max-w-md text-base leading-6 text-ink/80">
                Create a channel to receive those alerts.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {state.data.map((channel) => (
                <ChannelCard
                  key={channel.id}
                  channel={channel}
                  onSave={upsert}
                  onDelete={remove}
                />
              ))}
            </ul>
          )}
          <CreateChannelForm onCreated={upsert} />
        </div>
      ) : null}
    </PageSection>
  );
}

function focusField(id: string) {
  document.getElementById(id)?.focus();
}

function firstField(prefix: string, errors: ChannelFieldErrors): string | null {
  const field = FIELD_ORDER.find((item) => errors[item]);
  if (!field) return null;
  if (field === "webhook_url") return `${prefix}-webhook`;
  if (field === "bot_token") return `${prefix}-token`;
  if (field === "chat_id") return `${prefix}-chat`;
  return `${prefix}-${field}`;
}

function CreateChannelForm({ onCreated }: { onCreated: (channel: Channel) => void }) {
  const baseId = useId();
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const [draft, setDraft] = useState<ChannelDraft>(emptyChannelDraft);
  const [errors, setErrors] = useState<ChannelFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
      setPending(false);
    };
  }, []);

  function patch(next: Partial<ChannelDraft>) {
    setDraft((current) => ({ ...current, ...next }));
    const keys = Object.keys(next) as Array<keyof ChannelDraft>;
    setErrors((current) => {
      const cleared = { ...current };
      if (keys.includes("name")) delete cleared.name;
      if (keys.includes("type")) delete cleared.type;
      if (keys.includes("to")) delete cleared.to;
      if (keys.includes("webhookUrl")) delete cleared.webhook_url;
      if (keys.includes("botToken")) delete cleared.bot_token;
      if (keys.includes("chatId")) delete cleared.chat_id;
      if (keys.includes("url")) delete cleared.url;
      if (keys.includes("secret")) delete cleared.secret;
      return cleared;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const result = validateChannelDraft(draft);
    setErrors(result.errors);
    setFormError(null);
    const invalid = firstField(baseId, result.errors);
    if (!result.name || !result.config || invalid) {
      if (invalid) focusField(invalid);
      return;
    }

    pendingRef.current = true;
    setPending(true);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const channel = await createChannel({
        name: result.name,
        type: draft.type,
        config: result.config,
        enabled: draft.enabled,
      });
      if (request !== requestRef.current) return;
      setDraft(emptyChannelDraft());
      onCreated(channel);
      pendingRef.current = false;
      setPending(false);
    } catch (error) {
      if (request !== requestRef.current) return;
      const described = applyApiError(error, CHANNEL_FIELDS);
      setErrors(described.fields);
      setFormError(described.form);
      const field = firstField(baseId, described.fields);
      if (field) focusField(field);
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
        Create a channel
      </h3>
      <FormAlert message={formError} />
      <ChannelFields
        idPrefix={baseId}
        draft={draft}
        errors={errors}
        disabled={pending}
        onChange={patch}
      />
      <button type="submit" className={primaryButtonClass} disabled={pending} aria-busy={pending}>
        {pending ? "Creating channel" : "Create channel"}
      </button>
    </form>
  );
}

function ChannelCard({
  channel,
  onSave,
  onDelete,
}: {
  channel: Channel;
  onSave: (channel: Channel) => void;
  onDelete: (id: string) => void;
}) {
  const baseId = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ChannelDraft>(() => draftFromChannel(channel));
  const [errors, setErrors] = useState<ChannelFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "delete" | "test" | null>(null);
  const [testMessage, setTestMessage] = useState<string | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const pendingRef = useRef(false);

  useLayoutEffect(() => {
    return () => {
      pendingRef.current = false;
      setEditing(false);
    };
  }, []);

  function patch(next: Partial<ChannelDraft>) {
    setDraft((current) => ({ ...current, ...next }));
  }

  function openEdit() {
    setDraft(draftFromChannel(channel));
    setErrors({});
    setFormError(null);
    setEditing(true);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const result = validateChannelDraft(draft);
    setErrors(result.errors);
    setFormError(null);
    const invalid = firstField(baseId, result.errors);
    if (!result.name || !result.config || invalid) {
      if (invalid) focusField(invalid);
      return;
    }

    pendingRef.current = true;
    setPending("save");
    try {
      const updated = await updateChannel(channel.id, {
        name: result.name,
        config: result.config,
        enabled: draft.enabled,
      });
      onSave(updated);
      setDraft(draftFromChannel(updated));
      setEditing(false);
    } catch (error) {
      const described = applyApiError(error, CHANNEL_FIELDS);
      setErrors(described.fields);
      setFormError(described.form ?? messageOf(error, "Could not save this channel."));
      const field = firstField(baseId, described.fields);
      if (field) focusField(field);
    } finally {
      pendingRef.current = false;
      setPending(null);
    }
  }

  async function onTest() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("test");
    setTestMessage(null);
    setTestError(null);
    try {
      await testChannel(channel.id);
      setTestMessage("Test alert sent");
    } catch (error) {
      setTestError(messageOf(error, "Could not send a test alert."));
    } finally {
      pendingRef.current = false;
      setPending(null);
    }
  }

  async function onConfirmDelete() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("delete");
    setFormError(null);
    try {
      await deleteChannel(channel.id);
      onDelete(channel.id);
    } catch (error) {
      setFormError(messageOf(error, "Could not delete this channel."));
      pendingRef.current = false;
      setPending(null);
    }
  }

  const busy = pending !== null;

  return (
    <li className="rounded-2xl border border-ink/15 p-4 sm:p-5">
      <h3 className="break-words text-lg font-semibold text-ink">{channel.name}</h3>
      <p className="mt-1 text-base text-ink">
        {channelTypeLabel(channel.type)} · {channel.enabled ? "Enabled" : "Disabled"}
      </p>
      {channel.type === "email" ? (
        <p className="mt-1 break-all text-base text-ink">{channel.config.to}</p>
      ) : null}
      <div className="mt-4 flex flex-col gap-3">
        <button
          type="button"
          className={`${secondaryButtonClass} w-full sm:w-auto`}
          disabled={busy}
          aria-busy={pending === "test"}
          onClick={() => {
            void onTest();
          }}
        >
          {pending === "test" ? "Sending test alert" : "Send test alert"}
        </button>
        {testMessage ? (
          <p role="status" className="text-base font-medium text-ink">
            {testMessage}
          </p>
        ) : null}
        {testError ? (
          <p role="alert" className="text-sm font-medium text-ink">
            {testError}
          </p>
        ) : null}
        {editing ? (
          <form
            className="flex max-w-xl flex-col gap-4"
            aria-labelledby={`${baseId}-edit`}
            noValidate
            onSubmit={(event) => {
              void onSubmit(event);
            }}
          >
            <h4 id={`${baseId}-edit`} className="text-base font-semibold text-ink">
              Edit channel
            </h4>
            <FormAlert message={formError} />
            <ChannelFields
              idPrefix={baseId}
              draft={draft}
              errors={errors}
              disabled={busy}
              lockType
              onChange={patch}
            />
            <button
              type="submit"
              className={`${secondaryButtonClass} w-full sm:w-auto`}
              disabled={busy}
              aria-busy={pending === "save"}
            >
              {pending === "save" ? "Saving" : "Save channel"}
            </button>
            <button
              type="button"
              className={`${secondaryButtonClass} w-full sm:w-auto`}
              disabled={busy}
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            className={`${secondaryButtonClass} w-full sm:w-auto`}
            disabled={busy}
            onClick={openEdit}
          >
            Edit
          </button>
        )}
        {formError && !editing ? <FormAlert message={formError} /> : null}
        <ConfirmAction
          label="Delete"
          question={`Delete ${channel.name}? It will no longer receive alerts.`}
          confirmLabel="Delete channel"
          pendingLabel="Deleting"
          pending={pending === "delete"}
          disabled={busy && pending !== "delete"}
          onConfirm={() => {
            void onConfirmDelete();
          }}
        />
      </div>
    </li>
  );
}
