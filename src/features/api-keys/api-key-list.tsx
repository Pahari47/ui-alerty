"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/data-card";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { TextField } from "@/components/ui/field";
import { FieldError, fieldLabelClass } from "@/components/ui/form-field";
import { Page, PageHeader } from "@/components/ui/page";
import { ErrorState, FormAlert, LoadingSkeleton } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/dashboard-providers";
import type { WorkspaceRole } from "@/features/auth/types";
import { DownReminder } from "@/features/reports/down-reminder";
import { EmailReport } from "@/features/reports/email-report";
import { applyApiError } from "@/lib/form-error";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import { createApiKey, listApiKeys, revokeApiKey } from "@/features/api-keys/api";
import {
  API_KEY_ACCESSES,
  withoutSecret,
  type ApiKey,
  type ApiKeyAccess,
  type CreatedApiKey,
} from "@/features/api-keys/types";

function roleLabel(role: WorkspaceRole): string {
  if (role === "owner") return "Owner";
  return "Member";
}

function accessLabel(access: ApiKeyAccess): string {
  if (access === "read") return "Read";
  return "Write";
}

const flushCard =
  "[&>div]:rounded-none [&>div]:border-0 [&>div]:bg-transparent [&>div]:shadow-none";

export function ApiKeyList() {
  const session = useSession();
  const nameFieldId = useId();
  const { state, replace, retry } = useClientResource(listApiKeys);
  const [secret, setSecret] = useState<string | null>(null);
  const revealCount = useRef(0);
  const [revealToken, setRevealToken] = useState(0);

  function addKey(created: CreatedApiKey) {
    const listed = withoutSecret(created);
    replace((current) => {
      if (current.status !== "ready") return current;
      const rest = current.data.filter((item) => item.id !== listed.id);
      return { status: "ready", data: [listed, ...rest] };
    });
    revealCount.current += 1;
    setRevealToken(revealCount.current);
    setSecret(created.key);
  }

  function applyRevoked(apiKey: ApiKey) {
    replace((current) => {
      if (current.status !== "ready") return current;
      const exists = current.data.some((item) => item.id === apiKey.id);
      const data = exists
        ? current.data.map((item) => (item.id === apiKey.id ? apiKey : item))
        : [apiKey, ...current.data];
      return { status: "ready", data };
    });
  }

  function dismissSecret() {
    setSecret(null);
    requestAnimationFrame(() => {
      document.getElementById(nameFieldId)?.focus();
    });
  }

  return (
    <Page>
      <PageHeader
        title="Settings"
        description={
          session
            ? "Account, workspace, and API keys for this session."
            : "API keys let scripts call Alerty. A new key is shown once."
        }
      />
      <div className="@container flex max-w-[640px] min-w-0 flex-col gap-8">
        {session ? (
          <Panel>
            <PanelHeader title="Account" description="Name and email for this session." />
            <PanelBody>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-5 @md:grid-cols-2">
                <Identity term="Name" value={session.user.name} />
                <Identity term="Email" value={session.user.email} />
              </dl>
            </PanelBody>
          </Panel>
        ) : null}
        {session ? (
          <Panel>
            <PanelHeader title="Workspace" description="This session belongs to one workspace." />
            <PanelBody>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-5 @md:grid-cols-2">
                <Identity term="Name" value={session.workspace.name} />
                <Identity term="Role" value={roleLabel(session.workspace.role)} />
              </dl>
            </PanelBody>
          </Panel>
        ) : null}
        <Panel>
          <PanelHeader title="API keys" description="A new key is shown once." />
          {state.status === "loading" ? (
            <div className={flushCard}>
              <LoadingSkeleton label="Loading API keys" rows={3} />
            </div>
          ) : null}
          {state.status === "error" ? (
            <div className={flushCard}>
              <ErrorState message={state.message} onRetry={retry} />
            </div>
          ) : null}
          {state.status === "ready" ? (
            <>
              {state.data.length === 0 ? (
                <div className={flushCard}>
                  <EmptyState
                    title="No API keys yet"
                    description="Create an API key, then copy the secret into the client that should call Alerty."
                    action={
                      <Button
                        type="button"
                        onClick={() => {
                          document.getElementById(nameFieldId)?.focus();
                        }}
                      >
                        Create API key
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className={`${flushCard} sm:[&_td]:px-5 sm:[&_th]:px-5`}>
                  <DataTable label="API keys">
                    <DataTableHeader>
                      <tr>
                        <DataTableHead>Name</DataTableHead>
                        <DataTableHead>Access</DataTableHead>
                        <DataTableHead>Prefix</DataTableHead>
                        <DataTableHead>Created</DataTableHead>
                        <DataTableHead>Last used</DataTableHead>
                        <DataTableHead>
                          <span className="sr-only">Revoke</span>
                        </DataTableHead>
                      </tr>
                    </DataTableHeader>
                    <DataTableBody>
                      {state.data.map((apiKey) => (
                        <ApiKeyRow key={apiKey.id} apiKey={apiKey} onRevoked={applyRevoked} />
                      ))}
                    </DataTableBody>
                  </DataTable>
                </div>
              )}
              {secret ? (
                <div className="border-t border-border">
                  <RevealedKey key={revealToken} secret={secret} onDismiss={dismissSecret} />
                </div>
              ) : null}
              <div className="border-t border-border">
                <CreateApiKeyForm nameFieldId={nameFieldId} onCreated={addKey} />
              </div>
            </>
          ) : null}
        </Panel>
        <EmailReport />
        <DownReminder />
      </div>
    </Page>
  );
}

function Identity({ term, value }: { term: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium tracking-wide text-text-muted uppercase">{term}</dt>
      <dd className="mt-1 text-sm break-words text-text">{value}</dd>
    </div>
  );
}

function RevealedKey({ secret, onDismiss }: { secret: string; onDismiss: () => void }) {
  const titleId = useId();
  const noteId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const notify = useToast();

  useLayoutEffect(() => {
    panelRef.current?.focus();
  }, []);

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="region"
      aria-labelledby={titleId}
      aria-describedby={noteId}
      className="flex flex-col gap-4 p-4 outline-none sm:p-5"
    >
      <h3 id={titleId} className="text-xl font-semibold text-text">
        Copy your new API key
      </h3>
      <p id={noteId} className="max-w-[65ch] text-sm leading-6 text-text-muted">
        This is the only time this key is shown. Copy it now and store it somewhere safe. After
        you dismiss this panel, the list shows the prefix only.
      </p>
      <CodeBlock
        label="API key"
        code={secret}
        onCopied={() => {
          notify?.("API key copied");
        }}
      />
      <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={onDismiss}>
        Dismiss
      </Button>
    </div>
  );
}

function CreateApiKeyForm({
  nameFieldId,
  onCreated,
}: {
  nameFieldId: string;
  onCreated: (created: CreatedApiKey) => void;
}) {
  const titleId = useId();
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const accessLabelId = useId();
  const accessHintId = useId();
  const accessErrorId = useId();
  const [name, setName] = useState("");
  const [access, setAccess] = useState<ApiKeyAccess>("write");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [accessError, setAccessError] = useState<string | undefined>(undefined);
  const [pending, setPending] = useState(false);
  const accessDescribedBy = accessError ? `${accessHintId} ${accessErrorId}` : accessHintId;

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      pendingRef.current = false;
      setPending(false);
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setFieldError("Enter a name.");
      setError(null);
      document.getElementById(nameFieldId)?.focus();
      return;
    }
    if (trimmed.length > 200) {
      setFieldError("Name must be between 1 and 200 characters.");
      setError(null);
      document.getElementById(nameFieldId)?.focus();
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setError(null);
    setFieldError(undefined);
    setAccessError(undefined);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const created = await createApiKey(trimmed, access);
      if (request !== requestRef.current) return;
      setName("");
      setAccess("write");
      onCreated(created);
      pendingRef.current = false;
      setPending(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["name", "access"]);
      setFieldError(described.fields.name);
      setAccessError(described.fields.access);
      setError(described.form);
      if (described.fields.name) {
        document.getElementById(nameFieldId)?.focus();
      } else if (described.fields.access) {
        document.getElementById(`api-key-access-${access}`)?.focus();
      }
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      className="flex max-w-xl flex-col gap-4 p-4 sm:p-5"
      aria-labelledby={titleId}
      noValidate
      onSubmit={(event) => {
        void onSubmit(event);
      }}
    >
      <h3 id={titleId} className="text-xl font-semibold text-text">
        Create an API key
      </h3>
      <FormAlert message={error} />
      <TextField
        id={nameFieldId}
        label="Name"
        name="name"
        value={name}
        required
        maxLength={200}
        autoComplete="off"
        disabled={pending}
        placeholder="Deploy script"
        error={fieldError}
        hint="A label for this key. The secret is shown only once, after you create it."
        onChange={(value) => {
          setName(value);
          setFieldError(undefined);
        }}
      />
      <div className="flex flex-col gap-1.5">
        <span id={accessLabelId} className={fieldLabelClass}>
          Access
        </span>
        <div
          role="radiogroup"
          aria-labelledby={accessLabelId}
          aria-describedby={accessDescribedBy}
          aria-invalid={accessError ? true : undefined}
          className="flex flex-col"
        >
          {API_KEY_ACCESSES.map((option) => (
            <label
              key={option}
              className="inline-flex min-h-11 items-center gap-3 text-sm font-medium text-text"
            >
              <input
                id={`api-key-access-${option}`}
                type="radio"
                name="access"
                value={option}
                checked={access === option}
                disabled={pending}
                aria-describedby={accessDescribedBy}
                className="size-4 accent-accent disabled:cursor-not-allowed"
                onChange={() => {
                  setAccess(option);
                  setAccessError(undefined);
                }}
              />
              {accessLabel(option)}
            </label>
          ))}
        </div>
        <p id={accessHintId} className="max-w-[65ch] text-sm leading-5 text-text-muted">
          Write can change this workspace. Read can list monitors, projects, and channels.
        </p>
        <FieldError id={accessErrorId} error={accessError} />
      </div>
      <Button type="submit" className="w-full sm:w-auto" pending={pending} pendingLabel="Creating API key">
        Create API key
      </Button>
    </form>
  );
}

function ApiKeyRow({
  apiKey,
  onRevoked,
}: {
  apiKey: ApiKey;
  onRevoked: (apiKey: ApiKey) => void;
}) {
  const pendingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const revoked = apiKey.revoked_at !== null;

  useLayoutEffect(() => {
    return () => {
      pendingRef.current = false;
    };
  }, []);

  async function onConfirmRevoke() {
    if (pendingRef.current || revoked) return;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const updated = await revokeApiKey(apiKey.id);
      onRevoked(updated);
    } catch (caught) {
      setError(messageOf(caught, "Could not revoke this API key. Try again."));
      setConfirmOpen(false);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <DataTableRow>
      <DataTableCell>
        <span className="text-sm font-medium break-words text-text">{apiKey.name}</span>
        {error ? (
          <span className="mt-1 block">
            <FormAlert message={error} />
          </span>
        ) : null}
      </DataTableCell>
      <DataTableCell>
        <span className="text-sm text-text">{accessLabel(apiKey.access)}</span>
      </DataTableCell>
      <DataTableCell>
        <span className="font-mono text-[13px]">{apiKey.prefix}</span>
      </DataTableCell>
      <DataTableCell>
        <Timestamp value={apiKey.created_at} />
      </DataTableCell>
      <DataTableCell>
        {apiKey.last_used_at ? (
          <Timestamp value={apiKey.last_used_at} />
        ) : (
          <span className="text-text-subtle">Never used</span>
        )}
      </DataTableCell>
      <DataTableCell>
        {revoked ? (
          <span className="text-sm text-text-muted">Revoked</span>
        ) : (
          <Button type="button" variant="ghost" disabled={pending} onClick={() => setConfirmOpen(true)}>
            Revoke
          </Button>
        )}
        <ConfirmDialog
          open={confirmOpen}
          title={`Revoke ${apiKey.name}?`}
          description="This key stops working immediately."
          confirmLabel="Revoke API key"
          pendingLabel="Revoking"
          pending={pending}
          onConfirm={() => {
            void onConfirmRevoke();
          }}
          onClose={() => {
            if (!pending) setConfirmOpen(false);
          }}
        />
      </DataTableCell>
    </DataTableRow>
  );
}

