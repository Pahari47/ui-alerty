"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Hash, Mail, Send, Webhook, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Page, PageHeader } from "@/components/ui/page";
import { ErrorState, FormAlert, LoadingSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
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
import type { Channel, ChannelType } from "@/features/channels/types";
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

const TYPE_ICONS: Record<ChannelType, LucideIcon> = {
  email: Mail,
  slack: Hash,
  telegram: Send,
  webhook: Webhook,
};

export function ChannelList() {
  const { state, replace, retry } = useClientResource(listChannels);
  const [createOpen, setCreateOpen] = useState(false);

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

  const ready = state.status === "ready";

  return (
    <Page>
      <PageHeader
        title="Channels"
        description="Every enabled channel receives a down alert and a recovery alert."
        actions={
          ready ? (
            <Button type="button" onClick={() => setCreateOpen(true)}>
              Create channel
            </Button>
          ) : null
        }
      />
      {state.status === "loading" ? <LoadingSkeleton label="Loading channels" /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {ready ? (
        <div className="flex min-w-0 flex-col gap-6">
          {state.data.length === 0 ? (
            <EmptyState
              title="No channels yet"
              description="Create a channel to receive those alerts."
              action={
                <Button type="button" onClick={() => setCreateOpen(true)}>
                  Create channel
                </Button>
              }
            />
          ) : (
            <ul className="overflow-hidden rounded-lg border border-border bg-surface">
              {state.data.map((channel, index) => (
                <ChannelCard
                  key={channel.id}
                  channel={channel}
                  divided={index > 0}
                  onSave={upsert}
                  onDelete={remove}
                />
              ))}
            </ul>
          )}
          <Dialog
            open={createOpen}
            title="Create a channel"
            description="Every enabled channel receives a down alert and a recovery alert."
            onClose={() => setCreateOpen(false)}
            initialFocus="field"
          >
            <CreateChannelForm
              onCreated={(channel) => {
                upsert(channel);
                setCreateOpen(false);
              }}
            />
          </Dialog>
        </div>
      ) : null}
    </Page>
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
  const notify = useToast();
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
      notify?.("Channel created");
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
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        void onSubmit(event);
      }}
    >
      <FormAlert message={formError} />
      <ChannelFields
        idPrefix={baseId}
        draft={draft}
        errors={errors}
        disabled={pending}
        onChange={patch}
      />
      <Button type="submit" className="w-full" pending={pending} pendingLabel="Creating channel">
        Create channel
      </Button>
    </form>
  );
}

function ChannelCard({
  channel,
  divided,
  onSave,
  onDelete,
}: {
  channel: Channel;
  divided: boolean;
  onSave: (channel: Channel) => void;
  onDelete: (id: string) => void;
}) {
  const baseId = useId();
  const notify = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ChannelDraft>(() => draftFromChannel(channel));
  const [errors, setErrors] = useState<ChannelFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "delete" | "test" | null>(null);
  const [testMessage, setTestMessage] = useState<string | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const Icon = TYPE_ICONS[channel.type];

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
      notify?.("Test alert sent");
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
    <li className={divided ? "border-t border-border" : undefined}>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface-muted text-text"
          >
            <Icon className="size-4" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="text-sm font-medium break-words text-text">{channel.name}</h2>
              <Badge>{channel.enabled ? "Enabled" : "Disabled"}</Badge>
            </div>
            <p className="mt-1 text-xs text-text-muted">{channelTypeLabel(channel.type)}</p>
            {channel.type === "email" ? (
              <p className="mt-1 text-sm break-all text-text">{channel.config.to}</p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              aria-busy={pending === "test"}
              pending={pending === "test"}
              pendingLabel="Sending test alert"
              onClick={() => {
                void onTest();
              }}
            >
              Send test alert
            </Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={openEdit}>
              Edit
            </Button>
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
          {testMessage ? (
            <p role={notify ? undefined : "status"} className="text-sm text-text">
              {testMessage}
            </p>
          ) : null}
          {testError ? (
            <p role="alert" className="text-sm font-medium text-text">
              {testError}
            </p>
          ) : null}
          {formError && !editing ? <FormAlert message={formError} /> : null}
        </div>
      </div>
      <Dialog
        open={editing}
        title="Edit channel"
        onClose={() => {
          if (pending !== "save") setEditing(false);
        }}
        dismissible={pending !== "save"}
        initialFocus="field"
      >
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            void onSubmit(event);
          }}
        >
          <FormAlert message={formError} />
          <ChannelFields
            idPrefix={baseId}
            draft={draft}
            errors={errors}
            disabled={busy}
            lockType
            onChange={patch}
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              className="w-full sm:w-auto"
              disabled={busy}
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={busy && pending !== "save"}
              pending={pending === "save"}
              pendingLabel="Saving"
            >
              Save channel
            </Button>
          </div>
        </form>
      </Dialog>
    </li>
  );
}
