"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cx } from "@/components/ui/cx";
import { Dialog } from "@/components/ui/dialog";
import { Page, PageHeader } from "@/components/ui/page";
import { ErrorState, FormAlert } from "@/components/ui/states";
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
import { ChannelMark } from "@/features/channels/channel-icons";
import type { Channel, ChannelType } from "@/features/channels/types";
import {
  CHANNEL_FIELDS,
  channelDraftForType,
  channelTypeLabel,
  draftFromChannel,
  validateChannelDraft,
  type ChannelDraft,
  type ChannelField,
  type ChannelFieldErrors,
} from "@/features/channels/validation";

const CHANNEL_TYPES: readonly ChannelType[] = ["email", "slack", "telegram", "webhook"];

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

const EMPTY_CHANNELS: Channel[] = [];

type PendingAction = "save" | "toggle" | "test" | "delete";

export function ChannelList() {
  const { state, replace, retry } = useClientResource(listChannels);
  const [createType, setCreateType] = useState<ChannelType | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [groupType, setGroupType] = useState<ChannelType | null>(null);

  const channels = state.status === "ready" ? state.data : EMPTY_CHANNELS;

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
    const next = channels.filter((item) => item.id !== id);
    replace((current) => {
      if (current.status !== "ready") return current;
      return { status: "ready", data: current.data.filter((item) => item.id !== id) };
    });
    setEditingId((current) => (current === id ? null : current));
    setGroupType((current) => {
      if (!current) return null;
      return next.some((item) => item.type === current) ? current : null;
    });
  }

  function handleCreated(channel: Channel) {
    upsert(channel);
    setCreateType(null);
    const editing = channels.find((item) => item.id === editingId);
    if (editing && editing.type === channel.type && groupType !== channel.type) {
      setEditingId(null);
      setGroupType(channel.type);
    }
  }

  const ready = state.status === "ready";
  if (ready && groupType && !channels.some((item) => item.type === groupType)) {
    setGroupType(null);
  }
  if (ready && editingId && !channels.some((item) => item.id === editingId)) {
    setEditingId(null);
  }

  const editing = channels.find((item) => item.id === editingId) ?? null;
  const grouped = groupType ? channels.filter((item) => item.type === groupType) : EMPTY_CHANNELS;

  return (
    <Page>
      <PageHeader
        title="Channels"
        description="Every enabled channel receives a down alert and a recovery alert."
      />
      {state.status === "loading" ? <ChannelGridSkeleton /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {ready ? (
        <div className="flex min-w-0 flex-col gap-6">
          <div role="group" aria-label="Channel types" className="flex flex-wrap gap-4">
            {CHANNEL_TYPES.map((type) => {
              const matches = channels.filter((item) => item.type === type);
              const on = matches.some((item) => item.enabled);
              const label = channelTypeLabel(type);
              const status = on ? "On" : "Off";
              return (
                <button
                  key={type}
                  type="button"
                  className="flex size-[120px] shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-border bg-surface px-2 text-text transition-colors duration-150 hover:bg-surface-muted active:bg-surface-muted"
                  onClick={() => {
                    if (matches.length === 0) {
                      setCreateType(type);
                      return;
                    }
                    if (matches.length === 1) {
                      setEditingId(matches[0].id);
                      return;
                    }
                    setGroupType(type);
                  }}
                >
                  <ChannelMark type={type} active={on} />
                  <span className="flex flex-col items-center gap-0.5">
                    <span className="text-sm font-medium leading-5 text-text">{label}</span>
                    <span className="text-xs leading-4 text-text-muted">{status}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <Dialog
            open={groupType !== null && grouped.length > 0}
            title={groupType ? `${channelTypeLabel(groupType)} channels` : "Channels"}
            onClose={() => setGroupType(null)}
          >
            {groupType && grouped.length > 0 ? (
              <ChannelGroup
                channels={grouped}
                onSave={upsert}
                onRemoved={remove}
                onEdit={(channel) => setEditingId(channel.id)}
                onAddAnother={() => setCreateType(groupType)}
              />
            ) : null}
          </Dialog>
          {editing ? (
            <ChannelEditor
              key={editing.id}
              channel={editing}
              includeActions={groupType === null}
              onAddAnother={
                groupType === null
                  ? () => {
                      setCreateType(editing.type);
                    }
                  : undefined
              }
              onSave={upsert}
              onRemoved={remove}
              onClose={() => setEditingId(null)}
            />
          ) : null}
          <Dialog
            open={createType !== null}
            title="Create a channel"
            description="Every enabled channel receives a down alert and a recovery alert."
            onClose={() => setCreateType(null)}
            initialFocus="field"
          >
            {createType ? (
              <CreateChannelForm key={createType} type={createType} onCreated={handleCreated} />
            ) : null}
          </Dialog>
        </div>
      ) : null}
    </Page>
  );
}

function ChannelGridSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-wrap gap-4">
      <p role="status" className="sr-only">
        Loading channels
      </p>
      {CHANNEL_TYPES.map((type) => (
        <div key={type} className="size-[120px] rounded-lg bg-text/10 motion-safe:animate-pulse" />
      ))}
    </div>
  );
}

function destinationOf(channel: Channel): string {
  if (channel.type === "email") return channel.config.to;
  if (channel.type === "slack") return channel.config.webhook_url;
  if (channel.type === "telegram") return channel.config.chat_id;
  return channel.config.url;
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

function CreateChannelForm({
  type,
  onCreated,
}: {
  type: ChannelType;
  onCreated: (channel: Channel) => void;
}) {
  const baseId = useId();
  const notify = useToast();
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const [draft, setDraft] = useState<ChannelDraft>(() => channelDraftForType(type));
  const [errors, setErrors] = useState<ChannelFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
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
      notify?.("Channel created");
      pendingRef.current = false;
      setPending(false);
      onCreated(channel);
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
        lockType
        onChange={patch}
      />
      <Button type="submit" className="w-full" pending={pending} pendingLabel="Creating channel">
        Create channel
      </Button>
    </form>
  );
}

function useChannelOps(
  channel: Channel,
  onSave: (channel: Channel) => void,
  onRemoved: (id: string) => void,
  onUpdated?: (channel: Channel) => void,
) {
  const notify = useToast();
  const pendingRef = useRef(false);
  const mountedRef = useRef(true);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useLayoutEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      pendingRef.current = false;
    };
  }, []);

  function lock(next: PendingAction): boolean {
    if (pendingRef.current) return false;
    pendingRef.current = true;
    setPending(next);
    return true;
  }

  function unlock() {
    pendingRef.current = false;
    if (mountedRef.current) setPending(null);
  }

  async function onToggle() {
    if (!lock("toggle")) return;
    setActionError(null);
    try {
      const updated = await updateChannel(channel.id, {
        name: channel.name,
        config: channel.config,
        enabled: !channel.enabled,
      });
      onSave(updated);
      if (mountedRef.current) onUpdated?.(updated);
    } catch (error) {
      if (!mountedRef.current) return;
      setActionError(messageOf(error, "Could not update this channel. Try again."));
    } finally {
      unlock();
    }
  }

  async function onTest() {
    if (!lock("test")) return;
    setTestError(null);
    try {
      await testChannel(channel.id);
      notify?.("Test alert sent");
    } catch (error) {
      if (!mountedRef.current) return;
      setTestError(messageOf(error, "Could not send a test alert. Try again."));
    } finally {
      unlock();
    }
  }

  async function onConfirmDelete() {
    if (!lock("delete")) return;
    setActionError(null);
    try {
      await deleteChannel(channel.id);
      onRemoved(channel.id);
    } catch (error) {
      if (!mountedRef.current) return;
      setActionError(messageOf(error, "Could not delete this channel. Try again."));
      setDeleteOpen(false);
    } finally {
      unlock();
    }
  }

  return {
    pendingRef,
    pending,
    setPending,
    actionError,
    setActionError,
    testError,
    deleteOpen,
    setDeleteOpen,
    lock,
    unlock,
    onToggle,
    onTest,
    onConfirmDelete,
  };
}

function EnableSwitch({
  channel,
  disabled,
  onToggle,
}: {
  channel: Channel;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={channel.enabled}
      aria-label={`${channel.enabled ? "Disable" : "Enable"} ${channel.name}`}
      disabled={disabled}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-1 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-60"
      onClick={onToggle}
    >
      <span>{channel.enabled ? "Enabled" : "Disabled"}</span>
      <span
        aria-hidden="true"
        className={cx(
          "relative h-5 w-9 shrink-0 rounded-full border border-border transition-colors duration-150",
          channel.enabled ? "bg-text" : "bg-surface-muted",
        )}
      >
        <span
          className={cx(
            "absolute top-0.5 size-3.5 rounded-full bg-surface",
            channel.enabled ? "right-0.5" : "left-0.5",
          )}
        />
      </span>
    </button>
  );
}

function ChannelActionBar({
  channel,
  pending,
  onToggle,
  onTest,
  onEdit,
  onDelete,
}: {
  channel: Channel;
  pending: PendingAction | null;
  onToggle: () => void;
  onTest: () => void;
  onEdit?: () => void;
  onDelete: () => void;
}) {
  const busy = pending !== null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <EnableSwitch
        channel={channel}
        disabled={busy}
        onToggle={() => {
          void onToggle();
        }}
      />
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        pending={pending === "test"}
        pendingLabel="Sending test alert"
        onClick={() => {
          void onTest();
        }}
      >
        Send test alert
      </Button>
      {onEdit ? (
        <Button type="button" variant="secondary" disabled={busy} onClick={onEdit}>
          Edit
        </Button>
      ) : null}
      <Button type="button" variant="destructive" disabled={busy} onClick={onDelete}>
        Delete
      </Button>
    </div>
  );
}

function ChannelEditor({
  channel,
  includeActions,
  onAddAnother,
  onSave,
  onRemoved,
  onClose,
}: {
  channel: Channel;
  includeActions: boolean;
  onAddAnother?: () => void;
  onSave: (channel: Channel) => void;
  onRemoved: (id: string) => void;
  onClose: () => void;
}) {
  const baseId = useId();
  const [draft, setDraft] = useState<ChannelDraft>(() => draftFromChannel(channel));
  const [errors, setErrors] = useState<ChannelFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const ops = useChannelOps(channel, onSave, onRemoved, (updated) => {
    setDraft((current) => ({ ...current, enabled: updated.enabled }));
  });
  const busy = ops.pending !== null;

  function patch(next: Partial<ChannelDraft>) {
    setDraft((current) => ({ ...current, ...next }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ops.pendingRef.current) return;
    const result = validateChannelDraft(draft);
    setErrors(result.errors);
    setFormError(null);
    const invalid = firstField(baseId, result.errors);
    if (!result.name || !result.config || invalid) {
      if (invalid) focusField(invalid);
      return;
    }
    if (!ops.lock("save")) return;
    try {
      const updated = await updateChannel(channel.id, {
        name: result.name,
        config: result.config,
        enabled: draft.enabled,
      });
      onSave(updated);
      setDraft(draftFromChannel(updated));
      ops.unlock();
      onClose();
    } catch (error) {
      const described = applyApiError(error, CHANNEL_FIELDS);
      setErrors(described.fields);
      setFormError(described.form ?? messageOf(error, "Could not save this channel."));
      const field = firstField(baseId, described.fields);
      if (field) focusField(field);
      ops.unlock();
    }
  }

  return (
    <Dialog
      open
      title="Edit channel"
      onClose={() => {
        if (ops.pending !== "save" && ops.pending !== "delete") onClose();
      }}
      dismissible={ops.pending !== "save" && ops.pending !== "delete"}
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
          showEnabled={!includeActions}
          onChange={patch}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            className="w-full sm:w-auto"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={busy && ops.pending !== "save"}
            pending={ops.pending === "save"}
            pendingLabel="Saving"
          >
            Save channel
          </Button>
        </div>
      </form>
      {includeActions ? (
        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
          <ChannelActionBar
            channel={channel}
            pending={ops.pending}
            onToggle={ops.onToggle}
            onTest={ops.onTest}
            onDelete={() => ops.setDeleteOpen(true)}
          />
          <FormAlert message={ops.testError} />
          <FormAlert message={ops.actionError} />
          {onAddAnother ? (
            <Button
              type="button"
              variant="ghost"
              className="self-start px-2"
              disabled={busy}
              onClick={onAddAnother}
            >
              Add another
            </Button>
          ) : null}
        </div>
      ) : null}
      <ConfirmDialog
        open={ops.deleteOpen}
        title={`Delete ${channel.name}?`}
        description="It will no longer receive alerts."
        confirmLabel="Delete channel"
        pendingLabel="Deleting"
        pending={ops.pending === "delete"}
        onConfirm={() => {
          void ops.onConfirmDelete();
        }}
        onClose={() => {
          if (ops.pending !== "delete") ops.setDeleteOpen(false);
        }}
      />
    </Dialog>
  );
}

function ChannelGroup({
  channels,
  onSave,
  onRemoved,
  onEdit,
  onAddAnother,
}: {
  channels: Channel[];
  onSave: (channel: Channel) => void;
  onRemoved: (id: string) => void;
  onEdit: (channel: Channel) => void;
  onAddAnother: () => void;
}) {
  return (
    <div className="flex flex-col">
      <ul className="flex flex-col divide-y divide-border">
        {channels.map((channel) => (
          <ChannelGroupRow
            key={channel.id}
            channel={channel}
            onSave={onSave}
            onRemoved={onRemoved}
            onEdit={() => onEdit(channel)}
          />
        ))}
      </ul>
      <div className="mt-4 border-t border-border pt-3">
        <Button type="button" variant="ghost" className="-ml-2 self-start px-2" onClick={onAddAnother}>
          Add another
        </Button>
      </div>
    </div>
  );
}

function ChannelGroupRow({
  channel,
  onSave,
  onRemoved,
  onEdit,
}: {
  channel: Channel;
  onSave: (channel: Channel) => void;
  onRemoved: (id: string) => void;
  onEdit: () => void;
}) {
  const ops = useChannelOps(channel, onSave, onRemoved);
  const destination = destinationOf(channel);

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-text">{channel.name}</p>
        <p className="mt-0.5 truncate font-mono text-sm text-text-muted" title={destination}>
          {destination}
        </p>
      </div>
      <ChannelActionBar
        channel={channel}
        pending={ops.pending}
        onToggle={ops.onToggle}
        onTest={ops.onTest}
        onEdit={onEdit}
        onDelete={() => ops.setDeleteOpen(true)}
      />
      <FormAlert message={ops.testError} />
      <FormAlert message={ops.actionError} />
      <ConfirmDialog
        open={ops.deleteOpen}
        title={`Delete ${channel.name}?`}
        description="It will no longer receive alerts."
        confirmLabel="Delete channel"
        pendingLabel="Deleting"
        pending={ops.pending === "delete"}
        onConfirm={() => {
          void ops.onConfirmDelete();
        }}
        onClose={() => {
          if (ops.pending !== "delete") ops.setDeleteOpen(false);
        }}
      />
    </li>
  );
}
