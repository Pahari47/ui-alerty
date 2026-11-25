"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copyText } from "@/components/ui/copy-text";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { TextField } from "@/components/ui/field";
import { FieldError, fieldLabelClass } from "@/components/ui/form-field";
import { Page, PageHeader } from "@/components/ui/page";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { notifyFormError, useToast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/dashboard-providers";
import type { WorkspaceRole } from "@/features/auth/types";
import { BillingSummary } from "@/features/billing/billing-summary";
import { getWorkspace } from "@/features/reports/api";
import { DownReminder } from "@/features/reports/down-reminder";
import { EmailReport } from "@/features/reports/email-report";
import type { Workspace } from "@/features/reports/types";
import { PingKeySection } from "@/features/workspace/ping-key";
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

export function ApiKeyList() {
  const session = useSession();
  const nameFieldId = useId();
  const createButtonId = useId();
  const { state, replace, retry } = useClientResource("api-keys", listApiKeys);
  const {
    state: workspaceState,
    replace: replaceWorkspace,
    retry: retryWorkspace,
  } = useClientResource("workspace", getWorkspace);
  const setWorkspace = useCallback(
    (workspace: Workspace) => {
      replaceWorkspace({ status: "ready", data: workspace });
    },
    [replaceWorkspace],
  );
  const [secret, setSecret] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useLayoutEffect(() => {
    return () => {
      setCreateOpen(false);
      setSecret(null);
    };
  }, []);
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
      document.getElementById(createButtonId)?.focus();
    });
  }

  return (
    <Page>
      <PageHeader
        title="Settings"
        description={
          session
            ? "Account, workspace, billing, and API keys for this session."
            : "API keys let scripts call Alerty. A new key is shown once."
        }
      />
      <div className="flex min-w-0 flex-col divide-y divide-border [&>*]:py-8 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
        {session ? (
          <div className="grid min-w-0 gap-8 lg:grid-cols-2">
            <section className="min-w-0">
              <h2 className="text-xl font-semibold text-text">Account</h2>
              <p className="mt-1 text-sm leading-6 text-text-muted">Name and email for this session.</p>
              <dl className="mt-4 flex flex-col gap-3">
                <Identity term="Name" value={session.user.name} />
                <Identity term="Email" value={session.user.email} />
              </dl>
            </section>
            <section className="min-w-0">
              <h2 className="text-xl font-semibold text-text">Workspace</h2>
              <p className="mt-1 text-sm leading-6 text-text-muted">This session belongs to one workspace.</p>
              <dl className="mt-4 flex flex-col gap-3">
                <Identity term="Name" value={session.workspace.name} />
                <Identity term="Role" value={roleLabel(session.workspace.role)} />
              </dl>
            </section>
          </div>
        ) : null}
        <PingKeySection state={workspaceState} onWorkspace={setWorkspace} onRetry={retryWorkspace} />
        <section className="flex min-w-0 flex-col gap-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-text">API keys</h2>
              <p className="mt-1 text-sm leading-6 text-text-muted">A new key is shown once.</p>
            </div>
            <Button
              id={createButtonId}
              type="button"
              size="small"
              className="shrink-0"
              onClick={() => setCreateOpen(true)}
            >
              Create API key
            </Button>
          </div>
          {state.status === "loading" ? <LoadingSkeleton label="Loading API keys" rows={3} /> : null}
          {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
          {state.status === "ready" ? (
            <>
              {state.data.length === 0 ? (
                <EmptyState
                  title="No API keys yet"
                  description="Create an API key, then copy the secret into the client that should call Alerty."
                  action={
                    <Button type="button" size="small" onClick={() => setCreateOpen(true)}>
                      Create API key
                    </Button>
                  }
                />
              ) : (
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
              )}
              {secret ? <RevealedKey key={revealToken} secret={secret} onDismiss={dismissSecret} /> : null}
              <CreateApiKeyForm
                open={createOpen}
                nameFieldId={nameFieldId}
                onClose={() => setCreateOpen(false)}
                onCreated={(created) => {
                  addKey(created);
                  setCreateOpen(false);
                }}
              />
            </>
          ) : null}
        </section>
        <BillingSummary />
        {session?.workspace.role === "owner" && workspaceState.status === "ready" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <EmailReport workspace={workspaceState.data} onWorkspace={setWorkspace} />
            <DownReminder workspace={workspaceState.data} onWorkspace={setWorkspace} />
          </div>
        ) : null}
      </div>
    </Page>
  );
}

function Identity({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <dt className="w-14 shrink-0 text-sm font-medium text-text">{term}</dt>
      <dd className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm text-text">
        <span className="min-w-0 flex-1 truncate" title={value}>
          {value}
        </span>
        <Lock aria-hidden="true" className="size-3.5 shrink-0 text-text-muted" strokeWidth={1.75} />
      </dd>
    </div>
  );
}

function RevealedKey({ secret, onDismiss }: { secret: string; onDismiss: () => void }) {
  const notify = useToast();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function onCopy() {
    try {
      await copyText(secret);
      setCopied(true);
      notify?.("API key copied");
    } catch {
      setCopied(false);
      notify?.error("Could not copy. Select the text and copy it manually.");
    }
  }

  return (
    <Dialog
      open
      title="New API key"
      description="This is the only time this key is shown. Copy it now and store it somewhere safe. After you cancel, the list shows the prefix only."
      onClose={onDismiss}
    >
      <div className="flex flex-col gap-4">
        <pre className="max-w-full rounded-lg bg-code-bg px-4 py-3 font-mono text-[13px] leading-6 break-all whitespace-pre-wrap text-code-text">
          <code>{secret}</code>
        </pre>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onDismiss}>
            Cancel
          </Button>
          <Button
            type="button"
            data-dialog-initial
            onClick={() => {
              void onCopy();
            }}
          >
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function CreateApiKeyForm({
  open,
  nameFieldId,
  onClose,
  onCreated,
}: {
  open: boolean;
  nameFieldId: string;
  onClose: () => void;
  onCreated: (created: CreatedApiKey) => void;
}) {
  const notify = useToast();
  const pendingRef = useRef(false);
  const requestRef = useRef(0);
  const accessLabelId = useId();
  const accessErrorId = useId();
  const [name, setName] = useState("");
  const [access, setAccess] = useState<ApiKeyAccess>("write");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [accessError, setAccessError] = useState<string | undefined>(undefined);
  const [pending, setPending] = useState(false);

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
      document.getElementById(nameFieldId)?.focus();
      return;
    }
    if (trimmed.length > 200) {
      setFieldError("Name must be between 1 and 200 characters.");
      document.getElementById(nameFieldId)?.focus();
      return;
    }

    pendingRef.current = true;
    setPending(true);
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
      notifyFormError(notify, described.form, described.fields, "Could not create this API key.");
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
    <Dialog
      open={open}
      title="Create an API key"
      onClose={onClose}
      initialFocus="field"
      dismissible={!pending}
    >
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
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
            aria-describedby={accessError ? accessErrorId : undefined}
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
          <FieldError id={accessErrorId} error={accessError} />
        </div>
        <div className="flex justify-end">
          <Button type="submit" size="small" pending={pending} pendingLabel="Creating API key">
            Create API key
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function ApiKeyRow({
  apiKey,
  onRevoked,
}: {
  apiKey: ApiKey;
  onRevoked: (apiKey: ApiKey) => void;
}) {
  const notify = useToast();
  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const revoked = apiKey.revoked_at !== null;

  useLayoutEffect(() => {
    return () => {
      pendingRef.current = false;
      setConfirmOpen(false);
    };
  }, []);

  async function onConfirmRevoke() {
    if (pendingRef.current || revoked) return;
    pendingRef.current = true;
    setPending(true);
    try {
      const updated = await revokeApiKey(apiKey.id);
      onRevoked(updated);
      setConfirmOpen(false);
    } catch (caught) {
      notify?.error(messageOf(caught, "Could not revoke this API key. Try again."));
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
      </DataTableCell>
      <DataTableCell>
        <span className="text-sm text-text">{accessLabel(apiKey.access)}</span>
      </DataTableCell>
      <DataTableCell>
        <span className="font-mono text-[13px]" title={apiKey.prefix}>
          {apiKey.prefix}...
        </span>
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
          <button
            type="button"
            disabled={pending}
            className="inline-flex min-h-8 cursor-pointer items-center text-sm font-medium text-down disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => setConfirmOpen(true)}
          >
            Revoke
          </button>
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

