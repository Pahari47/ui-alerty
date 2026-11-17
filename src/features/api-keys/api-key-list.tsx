"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { DataCard } from "@/components/ui/data-card";
import { EmptyState } from "@/components/ui/empty-state";
import { TextField } from "@/components/ui/field";
import { Page, PageHeader, SectionHeader } from "@/components/ui/page";
import { ErrorState, FormAlert, LoadingSkeleton } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/dashboard-providers";
import type { WorkspaceRole } from "@/features/auth/types";
import { CopySnippet } from "@/features/monitors/copy-snippet";
import { applyApiError } from "@/lib/form-error";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import { createApiKey, listApiKeys, revokeApiKey } from "@/features/api-keys/api";
import { withoutSecret, type ApiKey, type CreatedApiKey } from "@/features/api-keys/types";

function roleLabel(role: WorkspaceRole): string {
  if (role === "owner") return "Owner";
  return "Member";
}

export function ApiKeyList({ beforeApiKeys = null }: { beforeApiKeys?: ReactNode }) {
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

  const links = [
    ...(session
      ? [
          { href: "#account", label: "Account" },
          { href: "#workspace", label: "Workspace" },
        ]
      : []),
    ...(beforeApiKeys && session?.workspace.role === "owner"
      ? [
          { href: "#email-report", label: "Email report" },
          { href: "#down-reminder", label: "Down reminder" },
        ]
      : []),
    { href: "#api-keys", label: "API keys" },
  ];

  return (
    <Page>
      <PageHeader
        title="Settings"
        description={
          session
            ? "API keys for scripts, plus the account and workspace on this session."
            : "API keys let scripts call Alertify. A new key is shown once."
        }
      />
      <div className="flex max-w-[640px] flex-col gap-10">
        <nav aria-label="Settings" className="flex flex-wrap gap-x-4 gap-y-1">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center text-sm font-medium text-accent transition-colors duration-150 hover:text-accent-hover"
            >
              {link.label}
            </a>
          ))}
        </nav>
          {session ? (
            <section id="account" className="scroll-mt-20">
              <SectionHeader title="Account" description="Name and email for this session." />
              <DataCard className="mt-4 px-4 py-4 sm:px-5">
                <dl className="flex flex-col gap-5">
                  <Identity term="Name" value={session.user.name} />
                  <Identity term="Email" value={session.user.email} />
                </dl>
              </DataCard>
            </section>
          ) : null}
          {session ? (
            <section id="workspace" className="scroll-mt-20">
              <SectionHeader
                title="Workspace"
                description="This session belongs to one workspace."
              />
              <DataCard className="mt-4 px-4 py-4 sm:px-5">
                <dl className="flex flex-col gap-5">
                  <Identity term="Name" value={session.workspace.name} />
                  <Identity term="Role" value={roleLabel(session.workspace.role)} />
                </dl>
              </DataCard>
            </section>
          ) : null}
          {beforeApiKeys}
          <section id="api-keys" className="scroll-mt-20">
            <SectionHeader
              title="API keys"
              description="A new key is shown once. After that, this list keeps the prefix."
            />
            <div className="mt-4 flex min-w-0 flex-col gap-6">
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
                    <ul className="overflow-hidden rounded-lg border border-border bg-surface">
                      {state.data.map((apiKey, index) => (
                        <ApiKeyRow
                          key={apiKey.id}
                          apiKey={apiKey}
                          divided={index > 0}
                          onRevoked={applyRevoked}
                        />
                      ))}
                    </ul>
                  )}
                  {secret ? (
                    <RevealedKey key={revealToken} secret={secret} onDismiss={dismissSecret} />
                  ) : null}
                  <CreateApiKeyForm nameFieldId={nameFieldId} onCreated={addKey} />
                </>
              ) : null}
            </div>
          </section>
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
    <DataCard
      className="flex flex-col gap-4 p-4 sm:p-5"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="region"
        aria-labelledby={titleId}
        aria-describedby={noteId}
        className="flex flex-col gap-4 outline-none"
      >
        <h3 id={titleId} className="text-sm font-semibold text-text">
          Copy your new API key
        </h3>
        <p id={noteId} className="text-sm leading-6 text-text">
          This is the only time this key is shown. Copy it now and store it somewhere safe. After
          you dismiss this panel, the list shows the prefix only.
        </p>
        <CopySnippet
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
    </DataCard>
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
    <DataCard className="p-4 sm:p-5">
      <form
        className="flex max-w-xl flex-col gap-4"
        aria-labelledby={titleId}
        noValidate
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
        <h3 id={titleId} className="text-sm font-semibold text-text">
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
    </DataCard>
  );
}

function ApiKeyRow({
  apiKey,
  divided,
  onRevoked,
}: {
  apiKey: ApiKey;
  divided: boolean;
  onRevoked: (apiKey: ApiKey) => void;
}) {
  const pendingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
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
      setError(messageOf(caught, "Could not revoke this API key."));
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <li className={divided ? "border-t border-border" : undefined}>
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-sm font-medium break-words text-text">{apiKey.name}</h3>
          <Badge>{revoked ? "Revoked" : "Active"}</Badge>
        </div>
        <p className="text-sm break-all text-text">
          Prefix <span className="font-mono text-[13px]">{apiKey.prefix}</span>
        </p>
        <p className="text-xs leading-5 text-text-muted">
          Created <Timestamp value={apiKey.created_at} />
        </p>
        <p className="text-xs leading-5 text-text-muted">
          {apiKey.last_used_at ? (
            <>
              Last used <Timestamp value={apiKey.last_used_at} />
            </>
          ) : (
            "Never used"
          )}
        </p>
        {revoked ? null : (
          <div className="flex flex-col items-start gap-2">
            <ConfirmAction
              label="Revoke"
              question={`Revoke ${apiKey.name}? This key stops working immediately.`}
              confirmLabel="Revoke API key"
              pendingLabel="Revoking"
              pending={pending}
              onConfirm={() => {
                void onConfirmRevoke();
              }}
            />
            <FormAlert message={error} />
          </div>
        )}
      </div>
    </li>
  );
}

