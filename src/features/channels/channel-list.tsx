"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cx } from "@/components/ui/cx";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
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
import { ChannelGroups } from "@/features/channels/channel-groups";
import { ChannelFields } from "@/features/channels/channel-fields";
import { ChannelMark } from "@/features/channels/channel-icons";
import type { Channel, ChannelType } from "@/features/channels/types";
import {
  CHANNEL_FIELDS,
  alertModeLabel,
  channelDraftForType,
  channelTypeLabel,
  draftFromChannel,
  validateChannelDraft,
  type ChannelDraft,
  type ChannelField,
  type ChannelFieldErrors,
} from "@/features/channels/validation";

const CHANNELS_INTRO =
  "Each channel alerts on down, and on recovery unless it is set to down only.";

const CHANNEL_TYPES: readonly ChannelType[] = [
  "email",
  "slack",
  "discord",
  "msteams",
  "telegram",
  "ntfy",
  "pagerduty",
  "apprise",
  "webhook",
];

const FIELD_ORDER: ChannelField[] = [
  "name",
  "type",
  "to",
  "webhook_url",
  "bot_token",
  "chat_id",
  "server_url",
  "topic",
  "token",
  "integration_key",
  "url",
  "secret",
  "alert_mode",
];

const EMPTY_CHANNELS: Channel[] = [];

const typeBoxClass =
  "flex h-full min-h-[220px] w-full flex-col items-start gap-4 rounded-lg border border-border bg-surface p-6 text-left transition-colors duration-150 hover:bg-surface-muted";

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
      <PageHeader title="Channels" description={CHANNELS_INTRO} />
      {state.status === "loading" ? <ChannelGridSkeleton /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {ready ? (
        <div className="flex min-w-0 flex-col gap-6">
          <div className="@container min-w-0">
            <ul aria-label="Channel types" className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
              {CHANNEL_TYPES.map((type) => (
                <ChannelTypeBox
                  key={type}
                  type={type}
                  channels={channels.filter((item) => item.type === type)}
                  onCreate={() => setCreateType(type)}
                  onEdit={(channel) => setEditingId(channel.id)}
                  onOpenGroup={() => setGroupType(type)}
                  onSave={upsert}
                  onRemoved={remove}
                />
              ))}
            </ul>
          </div>
          <ChannelGroups channels={channels} />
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
              showEnabled={groupType !== null}
              onAddAnother={
                groupType === null
                  ? () => {
                      setCreateType(editing.type);
                    }
                  : undefined
              }
              onSave={upsert}
              onClose={() => setEditingId(null)}
            />
          ) : null}
          <Dialog
            open={createType !== null}
            title="Create a channel"
            description={CHANNELS_INTRO}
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
    <div aria-busy="true" className="@container min-w-0">
      <p role="status" className="sr-only">
        Loading channels
      </p>
      <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
        {CHANNEL_TYPES.map((type) => (
          <div key={type} className="min-h-[220px] rounded-lg bg-text/10 motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}

function destinationOf(channel: Channel): string | null {
  if (channel.type === "email") return channel.config.to;
  if (channel.type === "slack" || channel.type === "discord" || channel.type === "msteams") {
    return channel.config.webhook_url;
  }
  if (channel.type === "telegram") return channel.config.chat_id;
  if (channel.type === "ntfy") {
    const server = channel.config.server_url.replace(/\/+$/, "");
    return `${server}/${channel.config.topic}`;
  }
  if (channel.type === "pagerduty" || channel.type === "apprise") return null;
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
  if (field === "server_url") return `${prefix}-server`;
  if (field === "topic") return `${prefix}-topic`;
  if (field === "token") return `${prefix}-access-token`;
  if (field === "integration_key") return `${prefix}-integration-key`;
  if (field === "alert_mode") return `${prefix}-alert-mode`;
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
      if (keys.includes("serverUrl")) delete cleared.server_url;
      if (keys.includes("topic")) delete cleared.topic;
      if (keys.includes("token")) delete cleared.token;
      if (keys.includes("integrationKey")) delete cleared.integration_key;
      if (keys.includes("url")) delete cleared.url;
      if (keys.includes("secret")) delete cleared.secret;
      if (keys.includes("alertMode")) delete cleared.alert_mode;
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
    if (!result.name || !result.config || !result.alertMode || invalid) {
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
        alert_mode: result.alertMode,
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

function SwitchFace({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "flex h-7 w-11 shrink-0 items-center rounded-full border px-0.5 transition-colors duration-150",
        checked ? "justify-end border-up bg-up" : "justify-start border-border bg-surface-muted",
      )}
    >
      <span className="size-5 shrink-0 rounded-full border border-border-strong bg-surface" />
    </span>
  );
}

function EnableSwitch({
  checked,
  name,
  disabled,
  onToggle,
}: {
  checked: boolean;
  name: string;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={`${checked ? "Disable" : "Enable"} ${name}`}
      disabled={disabled}
      className="inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-md py-1 pr-2 text-sm font-medium text-text transition-colors duration-150 hover:bg-border active:bg-border disabled:cursor-not-allowed disabled:opacity-60"
      onClick={onToggle}
    >
      <SwitchFace checked={checked} />
      <span>{checked ? "Enabled" : "Disabled"}</span>
    </button>
  );
}

function DeleteChannelButton({
  name,
  disabled,
  className,
  onDelete,
}: {
  name: string;
  disabled: boolean;
  className?: string;
  onDelete: () => void;
}) {
  return (
    <IconButton
      label={`Delete ${name}`}
      disabled={disabled}
      className={cx("text-down", className)}
      onClick={onDelete}
    >
      <Trash2 aria-hidden="true" className="size-4 text-down" strokeWidth={1.75} />
    </IconButton>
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
        checked={channel.enabled}
        name={channel.name}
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
      <DeleteChannelButton name={channel.name} disabled={busy} onDelete={onDelete} />
    </div>
  );
}

function ChannelEditor({
  channel,
  showEnabled,
  onAddAnother,
  onSave,
  onClose,
}: {
  channel: Channel;
  showEnabled: boolean;
  onAddAnother?: () => void;
  onSave: (channel: Channel) => void;
  onClose: () => void;
}) {
  const baseId = useId();
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const [draft, setDraft] = useState<ChannelDraft>(() => draftFromChannel(channel));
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
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const result = validateChannelDraft(draft);
    setErrors(result.errors);
    setFormError(null);
    const invalid = firstField(baseId, result.errors);
    if (!result.name || !result.config || !result.alertMode || invalid) {
      if (invalid) focusField(invalid);
      return;
    }
    pendingRef.current = true;
    setPending(true);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const updated = await updateChannel(channel.id, {
        name: result.name,
        config: result.config,
        enabled: draft.enabled,
        alert_mode: result.alertMode,
      });
      if (request !== requestRef.current) return;
      onSave(updated);
      pendingRef.current = false;
      setPending(false);
      onClose();
    } catch (error) {
      if (request !== requestRef.current) return;
      const described = applyApiError(error, CHANNEL_FIELDS);
      setErrors(described.fields);
      setFormError(described.form ?? messageOf(error, "Could not save this channel."));
      const field = firstField(baseId, described.fields);
      if (field) focusField(field);
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      title="Edit channel"
      onClose={() => {
        if (!pending) onClose();
      }}
      dismissible={!pending}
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
          disabled={pending}
          lockType
          showEnabled={showEnabled}
          onChange={patch}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            className="w-full sm:w-auto"
            disabled={pending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="w-full sm:w-auto"
            pending={pending}
            pendingLabel="Saving"
          >
            Save channel
          </Button>
        </div>
      </form>
      {onAddAnother ? (
        <div className="mt-4 border-t border-border pt-3">
          <Button
            type="button"
            variant="ghost"
            className="self-start px-2"
            disabled={pending}
            onClick={onAddAnother}
          >
            Add another
          </Button>
        </div>
      ) : null}
    </Dialog>
  );
}

function TypeIdentity({
  type,
  active,
  title,
  detail,
  detailMono = false,
  mode,
  onEdit,
  editLabel,
  editDisabled,
}: {
  type: ChannelType;
  active: boolean;
  title: string;
  detail: string | null;
  detailMono?: boolean;
  mode?: string;
  onEdit?: () => void;
  editLabel?: string;
  editDisabled?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <ChannelMark type={type} active={active} />
      <div className="min-w-0 pt-0.5">
        {onEdit ? (
          <button
            type="button"
            className="max-w-full cursor-pointer truncate rounded-sm text-left text-base font-medium text-text underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            aria-label={editLabel}
            disabled={editDisabled}
            onClick={onEdit}
          >
            {title}
          </button>
        ) : (
          <p className="truncate text-base font-medium text-text">{title}</p>
        )}
        {detail ? (
          <p
            className={cx(
              "mt-0.5 truncate text-sm text-text-muted",
              detailMono ? "font-mono" : "tabular-nums",
            )}
            title={detailMono ? detail : undefined}
          >
            {detail}
          </p>
        ) : null}
        {mode ? <p className="mt-0.5 text-sm text-text-muted">{mode}</p> : null}
      </div>
    </div>
  );
}

function EmptyTypeBox({
  type,
  label,
  onEnable,
}: {
  type: ChannelType;
  label: string;
  onEnable: () => void;
}) {
  return (
    <li className={typeBoxClass}>
      <TypeIdentity type={type} active={false} title={label} detail={null} />
      <EnableSwitch checked={false} name={label} disabled={false} onToggle={onEnable} />
    </li>
  );
}

function SingleChannelBox({
  channel,
  onEdit,
  onSave,
  onRemoved,
}: {
  channel: Channel;
  onEdit: () => void;
  onSave: (channel: Channel) => void;
  onRemoved: (id: string) => void;
}) {
  const ops = useChannelOps(channel, onSave, onRemoved);
  const busy = ops.pending !== null;
  const destination = destinationOf(channel);
  const label = channelTypeLabel(channel.type);

  return (
    <li className={cx(typeBoxClass, "relative")}>
      <DeleteChannelButton
        name={channel.name}
        disabled={busy}
        className="absolute top-3 right-3"
        onDelete={() => ops.setDeleteOpen(true)}
      />
      <div className="w-full pr-12">
        <TypeIdentity
          type={channel.type}
          active={channel.enabled}
          title={label}
          detail={destination}
          detailMono
          mode={alertModeLabel(channel.alert_mode)}
          editLabel={`Edit ${channel.name}`}
          editDisabled={busy}
          onEdit={onEdit}
        />
      </div>
      <EnableSwitch
        checked={channel.enabled}
        name={channel.name}
        disabled={busy}
        onToggle={() => {
          void ops.onToggle();
        }}
      />
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        pending={ops.pending === "test"}
        pendingLabel="Sending test alert"
        onClick={() => {
          void ops.onTest();
        }}
      >
        Send test alert
      </Button>
      {ops.actionError || ops.testError ? (
        <div className="flex w-full flex-col gap-2">
          <FormAlert message={ops.actionError} />
          <FormAlert message={ops.testError} />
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
    </li>
  );
}

function MultiTypeBox({
  type,
  label,
  channels,
  onOpen,
}: {
  type: ChannelType;
  label: string;
  channels: Channel[];
  onOpen: () => void;
}) {
  const enabled = channels.some((channel) => channel.enabled);
  const countLabel = `${channels.length} channels`;
  const status = enabled ? "Enabled" : "Disabled";

  return (
    <li className="h-full min-h-[220px]">
      <button
        type="button"
        className={cx(typeBoxClass, "cursor-pointer active:bg-surface-muted")}
        aria-haspopup="dialog"
        aria-label={`Manage ${label}, ${countLabel}, ${status}`}
        onClick={onOpen}
      >
        <TypeIdentity type={type} active={enabled} title={label} detail={countLabel} />
        <span className="inline-flex min-h-11 items-center gap-3 text-sm font-medium text-text">
          <SwitchFace checked={enabled} />
          <span>{status}</span>
        </span>
      </button>
    </li>
  );
}

function ChannelTypeBox({
  type,
  channels,
  onCreate,
  onEdit,
  onOpenGroup,
  onSave,
  onRemoved,
}: {
  type: ChannelType;
  channels: Channel[];
  onCreate: () => void;
  onEdit: (channel: Channel) => void;
  onOpenGroup: () => void;
  onSave: (channel: Channel) => void;
  onRemoved: (id: string) => void;
}) {
  const label = channelTypeLabel(type);
  if (channels.length > 1) {
    return <MultiTypeBox type={type} label={label} channels={channels} onOpen={onOpenGroup} />;
  }
  if (channels.length === 1) {
    return (
      <SingleChannelBox
        channel={channels[0]}
        onEdit={() => onEdit(channels[0])}
        onSave={onSave}
        onRemoved={onRemoved}
      />
    );
  }
  return <EmptyTypeBox type={type} label={label} onEnable={onCreate} />;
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
        {destination ? (
          <p className="mt-0.5 truncate font-mono text-sm text-text-muted" title={destination}>
            {destination}
          </p>
        ) : null}
        <p className="mt-0.5 text-sm text-text-muted">{alertModeLabel(channel.alert_mode)}</p>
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
