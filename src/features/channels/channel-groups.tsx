"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/data-card";
import { EmptyState } from "@/components/ui/empty-state";
import { CheckboxField, TextField } from "@/components/ui/field";
import { FieldError, fieldLabelClass } from "@/components/ui/form-field";
import { RowActions } from "@/components/ui/row-actions";
import { useToast } from "@/components/ui/toast";
import { applyApiError } from "@/lib/form-error";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import { ErrorState, FormAlert } from "@/components/ui/states";
import {
  createChannelGroup,
  deleteChannelGroup,
  listChannelGroups,
  updateChannelGroup,
} from "@/features/channels/api";
import { channelTypeLabel } from "@/features/channels/validation";
import type { Channel, ChannelGroup } from "@/features/channels/types";

const NAME_MAX = 200;

export function sortChannelGroups(groups: readonly ChannelGroup[]): ChannelGroup[] {
  return [...groups].sort((left, right) => {
    const byName = left.name.localeCompare(right.name);
    if (byName !== 0) return byName;
    return left.id.localeCompare(right.id);
  });
}

function memberLine(group: ChannelGroup, channels: readonly Channel[]): string {
  if (group.channel_ids.length === 0) return "No channels";
  const names = new Map(channels.map((channel) => [channel.id, channel.name]));
  const labels = group.channel_ids
    .map((id) => names.get(id))
    .filter((name): name is string => typeof name === "string" && name.length > 0);
  if (labels.length === 0) return "No channels";
  return labels.join(", ");
}

async function loadGroups(signal: AbortSignal): Promise<ChannelGroup[]> {
  return sortChannelGroups(await listChannelGroups(signal));
}

export function ChannelGroups({ channels }: { channels: Channel[] }) {
  const titleId = useId();
  const notify = useToast();
  const { state, replace, retry } = useClientResource(loadGroups);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(null);
  const [formLocked, setFormLocked] = useState(false);
  const deleteLock = useRef(false);

  const groups = state.status === "ready" ? state.data : [];
  const editing = groups.find((group) => group.id === editingId) ?? null;
  const removing = groups.find((group) => group.id === deleteId) ?? null;
  const canCreate = channels.length > 0;

  function openCreate() {
    setRowError(null);
    setCreating(true);
  }

  function saveGroup(group: ChannelGroup) {
    replace((current) => {
      if (current.status !== "ready") return current;
      return {
        status: "ready",
        data: sortChannelGroups([...current.data.filter((item) => item.id !== group.id), group]),
      };
    });
  }

  async function confirmDelete() {
    if (!removing || deleteLock.current) return;
    deleteLock.current = true;
    setDeleting(true);
    setRowError(null);
    try {
      await deleteChannelGroup(removing.id);
      replace((current) => {
        if (current.status !== "ready") return current;
        return { status: "ready", data: current.data.filter((group) => group.id !== removing.id) };
      });
      setDeleteId(null);
    } catch (error) {
      setRowError({
        id: removing.id,
        message: messageOf(error, "Could not delete this group."),
      });
      setDeleteId(null);
    } finally {
      deleteLock.current = false;
      setDeleting(false);
    }
  }

  return (
    <Panel aria-labelledby={titleId}>
      <PanelHeader
        id={titleId}
        title="Groups"
        description="Channels that should alert together."
        actions={
          canCreate && groups.length > 0 ? (
            <Button type="button" onClick={openCreate}>
              Create group
            </Button>
          ) : null
        }
      />
      <PanelBody>
        {state.status === "loading" ? <GroupsSkeleton /> : null}
        {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
        {state.status === "ready" && groups.length === 0 ? (
          <EmptyState
            title="No groups yet"
            description={
              canCreate
                ? "Group channels that should receive the same alerts."
                : "Create a channel first. A group needs at least one."
            }
            action={
              canCreate ? (
                <Button type="button" onClick={openCreate}>
                  Create group
                </Button>
              ) : null
            }
          />
        ) : null}
        {state.status === "ready" && groups.length > 0 ? (
          <ul className="flex flex-col divide-y divide-border">
            {groups.map((group) => {
              const members = memberLine(group, channels);
              const busy = deleting && deleteId === group.id;
              return (
                <li key={group.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text">{group.name}</p>
                      <p className="mt-0.5 truncate text-sm text-text-muted" title={members}>
                        {members}
                      </p>
                    </div>
                    <RowActions
                      actions={[
                        {
                          label: "Edit",
                          disabled: deleting,
                          onSelect: () => {
                            setRowError(null);
                            setEditingId(group.id);
                          },
                        },
                        {
                          label: "Delete",
                          destructive: true,
                          disabled: deleting,
                          onSelect: () => {
                            setRowError(null);
                            setDeleteId(group.id);
                          },
                        },
                      ]}
                    />
                  </div>
                  {rowError?.id === group.id ? <FormAlert message={rowError.message} /> : null}
                  {busy ? <p className="sr-only">Deleting {group.name}</p> : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </PanelBody>
      <Dialog
        open={creating}
        title="Create a group"
        description="Select every channel this group should turn on."
        dismissible={!formLocked}
        onClose={() => {
          if (!formLocked) setCreating(false);
        }}
        initialFocus="field"
      >
        {creating ? (
          <GroupForm
            key="create"
            channels={channels}
            allowEmpty={false}
            submitLabel="Create group"
            pendingLabel="Creating group"
            onClose={() => setCreating(false)}
            onLocked={setFormLocked}
            onSubmit={async (input) => {
              const group = await createChannelGroup(input);
              saveGroup(group);
              notify?.("Group created");
              setCreating(false);
            }}
          />
        ) : null}
      </Dialog>
      <Dialog
        open={editing !== null}
        title="Edit group"
        dismissible={!formLocked}
        onClose={() => {
          if (!formLocked) setEditingId(null);
        }}
        initialFocus="field"
      >
        {editing ? (
          <GroupForm
            key={editing.id}
            channels={channels}
            group={editing}
            allowEmpty
            submitLabel="Save group"
            pendingLabel="Saving"
            onClose={() => setEditingId(null)}
            onLocked={setFormLocked}
            onSubmit={async (input) => {
              const group = await updateChannelGroup(editing.id, input);
              saveGroup(group);
              setEditingId(null);
            }}
          />
        ) : null}
      </Dialog>
      <ConfirmDialog
        open={removing !== null}
        title={removing ? `Delete ${removing.name}?` : "Delete group?"}
        description="Monitors using it will stop selecting these channels."
        confirmLabel="Delete group"
        pendingLabel="Deleting"
        pending={deleting}
        onConfirm={() => {
          void confirmDelete();
        }}
        onClose={() => {
          if (!deleting) setDeleteId(null);
        }}
      />
    </Panel>
  );
}

function GroupsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <p role="status" className="sr-only">
        Loading groups
      </p>
      <div className="h-4 w-40 rounded-md bg-text/10 motion-safe:animate-pulse" />
      <div className="h-4 w-64 max-w-full rounded-md bg-text/10 motion-safe:animate-pulse" />
    </div>
  );
}

function GroupForm({
  channels,
  group,
  allowEmpty,
  submitLabel,
  pendingLabel,
  onClose,
  onLocked,
  onSubmit,
}: {
  channels: Channel[];
  group?: ChannelGroup;
  allowEmpty: boolean;
  submitLabel: string;
  pendingLabel: string;
  onClose: () => void;
  onLocked: (locked: boolean) => void;
  onSubmit: (input: { name: string; channel_ids: string[] }) => Promise<void>;
}) {
  const baseId = useId();
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const [name, setName] = useState(group?.name ?? "");
  const [selected, setSelected] = useState<string[]>(() =>
    channels.filter((channel) => group?.channel_ids.includes(channel.id)).map((channel) => channel.id),
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const [channelError, setChannelError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    onLocked(pending);
    return () => onLocked(false);
  }, [onLocked, pending]);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
    };
  }, []);

  function toggle(channelId: string, checked: boolean) {
    setSelected((current) => {
      if (checked) return current.includes(channelId) ? current : [...current, channelId];
      return current.filter((id) => id !== channelId);
    });
    setChannelError(null);
    setFormError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const trimmed = name.trim();
    const nextNameError = !trimmed
      ? "Enter a name."
      : trimmed.length > NAME_MAX
        ? "Use 200 characters or fewer."
        : null;
    const nextChannelError =
      !allowEmpty && selected.length === 0 ? "Select at least one channel." : null;
    setNameError(nextNameError);
    setChannelError(nextChannelError);
    setFormError(null);
    if (nextNameError) {
      document.getElementById(`${baseId}-name`)?.focus();
      return;
    }
    if (nextChannelError) {
      const first = channels[0];
      if (first) document.getElementById(`${baseId}-channel-${first.id}`)?.focus();
      return;
    }

    const channelIds = channels.filter((channel) => selected.includes(channel.id)).map((channel) => channel.id);
    pendingRef.current = true;
    setPending(true);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      await onSubmit({ name: trimmed, channel_ids: channelIds });
      if (request !== requestRef.current) return;
      pendingRef.current = false;
      setPending(false);
    } catch (error) {
      if (request !== requestRef.current) return;
      const described = applyApiError(error, ["name", "channel_ids"]);
      setNameError(described.fields.name ?? null);
      setChannelError(described.fields.channel_ids ?? null);
      setFormError(described.form ?? messageOf(error, "Could not save this group."));
      if (described.fields.name) document.getElementById(`${baseId}-name`)?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        void submit(event);
      }}
    >
      <FormAlert message={formError} />
      <TextField
        id={`${baseId}-name`}
        label="Name"
        name="name"
        value={name}
        maxLength={NAME_MAX}
        required
        disabled={pending}
        error={nameError ?? undefined}
        autoComplete="off"
        onChange={(value) => {
          setName(value);
          setNameError(null);
          setFormError(null);
        }}
      />
      <fieldset className="flex min-w-0 flex-col gap-2" aria-describedby={`${baseId}-channels-hint`}>
        <legend className={fieldLabelClass}>Channels</legend>
        <p id={`${baseId}-channels-hint`} className="max-w-[65ch] text-sm leading-5 text-text-muted">
          {allowEmpty ? "An empty group selects nothing." : "Select at least one channel."}
        </p>
        {channels.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {channels.map((channel) => (
              <li key={channel.id}>
                <CheckboxField
                  id={`${baseId}-channel-${channel.id}`}
                  label={`${channel.name}, ${channelTypeLabel(channel.type)}`}
                  checked={selected.includes(channel.id)}
                  disabled={pending}
                  onChange={(checked) => toggle(channel.id, checked)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm leading-6 text-text-muted">No channels to add.</p>
        )}
        <FieldError id={`${baseId}-channels-error`} error={channelError ?? undefined} />
      </fieldset>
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
          pendingLabel={pendingLabel}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
