"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { TextField } from "@/components/ui/field";
import { ErrorNote, FormAlert, LoadingNote, PageSection } from "@/components/ui/states";
import { Timestamp } from "@/components/ui/timestamp";
import { primaryButtonClass, secondaryButtonClass } from "@/features/auth/classes";
import { CopySnippet } from "@/features/monitors/copy-snippet";
import { applyApiError } from "@/lib/form-error";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import { createApiKey, listApiKeys, revokeApiKey } from "@/features/api-keys/api";
import { withoutSecret, type ApiKey, type CreatedApiKey } from "@/features/api-keys/types";

export function ApiKeyList() {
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
    <PageSection title="Settings">
      {state.status === "loading" ? <LoadingNote label="Loading API keys" /> : null}
      {state.status === "error" ? <ErrorNote message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? (
        <div className="flex min-w-0 flex-col gap-8">
          <p className="max-w-2xl text-base leading-6 text-ink">
            API keys let scripts call Alertify. A new key is shown once. After that, this list
            keeps the prefix.
          </p>
          {state.data.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink/25 px-6 py-10">
              <h3 className="text-xl font-semibold text-ink">No API keys yet</h3>
              <p className="mt-3 max-w-md text-base leading-6 text-ink/80">
                Create an API key, then copy the secret into the client that should call Alertify.
              </p>
            </div>
          ) : (
            <ul className="flex min-w-0 flex-col gap-3">
              {state.data.map((apiKey) => (
                <ApiKeyRow key={apiKey.id} apiKey={apiKey} onRevoked={applyRevoked} />
              ))}
            </ul>
          )}
          {secret ? (
            <RevealedKey key={revealToken} secret={secret} onDismiss={dismissSecret} />
          ) : null}
          <CreateApiKeyForm nameFieldId={nameFieldId} onCreated={addKey} />
        </div>
      ) : null}
    </PageSection>
  );
}

function RevealedKey({ secret, onDismiss }: { secret: string; onDismiss: () => void }) {
  const titleId = useId();
  const noteId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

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
      className="flex max-w-xl flex-col gap-4 rounded-2xl border border-ink/15 p-5 sm:p-6"
    >
      <h3 id={titleId} className="text-lg font-semibold text-ink">
        Copy your new API key
      </h3>
      <p id={noteId} className="text-base leading-6 text-ink">
        This is the only time this key is shown. Copy it now and store it somewhere safe. After
        you dismiss this panel, the list shows the prefix only.
      </p>
      <CopySnippet label="API key" code={secret} />
      <button
        type="button"
        className={`${secondaryButtonClass} w-full sm:w-auto`}
        onClick={onDismiss}
      >
        Dismiss
      </button>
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
    <form
      className="flex max-w-xl flex-col gap-4 rounded-2xl border border-ink/15 p-5 sm:p-6"
      aria-labelledby={titleId}
      noValidate
      onSubmit={(event) => {
        void onSubmit(event);
      }}
    >
      <h3 id={titleId} className="text-lg font-semibold text-ink">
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
        error={fieldError}
        hint="A label for this key. The secret is shown only once, after you create it."
        onChange={(value) => {
          setName(value);
          setFieldError(undefined);
        }}
      />
      <button type="submit" className={primaryButtonClass} disabled={pending} aria-busy={pending}>
        {pending ? "Creating API key" : "Create API key"}
      </button>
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
  const titleId = useId();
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
    <li className="min-w-0 rounded-2xl border border-ink/15 p-4 sm:p-5">
      <h3 id={titleId} className="break-words text-lg font-semibold text-ink">
        {apiKey.name}
      </h3>
      <p className="mt-2 break-all text-base text-ink">
        Prefix <span className="font-mono">{apiKey.prefix}</span>
      </p>
      <p className="mt-1 text-base text-ink">
        Created <Timestamp value={apiKey.created_at} />
      </p>
      <p className="mt-1 text-base text-ink">
        {apiKey.last_used_at ? (
          <>
            Last used <Timestamp value={apiKey.last_used_at} />
          </>
        ) : (
          "Never used"
        )}
      </p>
      <p className="mt-1 text-base text-ink">{revoked ? "Revoked" : "Active"}</p>
      {revoked ? null : (
        <div className="mt-4 flex flex-col gap-3">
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
    </li>
  );
}
