"use client";

import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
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
import { Page, PageHeader } from "@/components/ui/page";
import { SectionTabs } from "@/components/ui/section-tabs";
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
import { withoutSecret, type ApiKey, type CreatedApiKey } from "@/features/api-keys/types";

function roleLabel(role: WorkspaceRole): string {
  if (role === "owner") return "Owner";
  return "Member";
}

function subscribeHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

function currentHash(): string {
  return window.location.hash.replace(/^#/, "");
}

function useLocationHash(): string {
  return useSyncExternalStore(subscribeHash, currentHash, () => "");
}

function selectHash(value: string) {
  const next = `#${value}`;
  if (window.location.hash === next) return;
  window.history.replaceState(null, "", next);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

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

  const owner = session?.workspace.role === "owner";
  const tabs = [
    ...(session
      ? [
          { value: "account", label: "Account" },
          { value: "workspace", label: "Workspace" },
        ]
      : []),
    ...(owner
      ? [
          { value: "email-report", label: "Email report" },
          { value: "down-reminder", label: "Down reminder" },
        ]
      : []),
    { value: "api-keys", label: "API keys" },
  ];
  const hash = useLocationHash();
  const selected = tabs.some((tab) => tab.value === hash) ? hash : (tabs[0]?.value ?? "api-keys");

  return (
    <Page>
      <PageHeader
        title="Settings"
        description={
          session
            ? "Account, workspace, and API keys for this session."
            : "API keys let scripts call Alertify. A new key is shown once."
        }
      />
      <div className="flex max-w-[640px] flex-col gap-8">
        <SectionTabs label="Settings" value={selected} onValueChange={selectHash} tabs={tabs}>
          {selected === "account" && session ? (
            <Panel>
              <PanelHeader title="Account" description="Name and email for this session." />
              <PanelBody>
                <dl className="flex flex-col gap-5">
                  <Identity term="Name" value={session.user.name} />
                  <Identity term="Email" value={session.user.email} />
                </dl>
              </PanelBody>
            </Panel>
          ) : null}
          {selected === "workspace" && session ? (
            <Panel>
              <PanelHeader title="Workspace" description="This session belongs to one workspace." />
              <PanelBody>
                <dl className="flex flex-col gap-5">
                  <Identity term="Name" value={session.workspace.name} />
                  <Identity term="Role" value={roleLabel(session.workspace.role)} />
                </dl>
              </PanelBody>
            </Panel>
          ) : null}
          {selected === "email-report" && owner ? <EmailReport /> : null}
          {selected === "down-reminder" && owner ? <DownReminder /> : null}
          {selected === "api-keys" ? (
            <div className="flex min-w-0 flex-col gap-6">
              {state.status === "loading" ? <LoadingSkeleton label="Loading API keys" rows={3} /> : null}
              {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
              {state.status === "ready" ? (
                <>
                  {state.data.length === 0 ? (
                    <EmptyState
                      title="No API keys yet"
                      description="Create an API key, then copy the secret into the client that should call Alertify."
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
                  ) : (
                    <DataTable label="API keys">
                      <DataTableHeader>
                        <tr>
                          <DataTableHead>Name</DataTableHead>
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
                  {secret ? (
                    <RevealedKey key={revealToken} secret={secret} onDismiss={dismissSecret} />
                  ) : null}
                  <CreateApiKeyForm nameFieldId={nameFieldId} onCreated={addKey} />
                </>
              ) : null}
            </div>
          ) : null}
        </SectionTabs>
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
    <Panel>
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
    </Panel>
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
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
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
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      const created = await createApiKey(trimmed);
      if (request !== requestRef.current) return;
      setName("");
      onCreated(created);
      pendingRef.current = false;
      setPending(false);
    } catch (caught) {
      if (request !== requestRef.current) return;
      const described = applyApiError(caught, ["name"]);
      setFieldError(described.fields.name);
      setError(described.form);
      if (described.fields.name) document.getElementById(nameFieldId)?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <Panel>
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
        <Button type="submit" className="w-full sm:w-auto" pending={pending} pendingLabel="Creating API key">
          Create API key
        </Button>
      </form>
    </Panel>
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

