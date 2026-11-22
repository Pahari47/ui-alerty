"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CodeRow } from "@/components/ui/code-row";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { ApiError } from "@/lib/api";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import { generatePingKey, getWorkspace, regeneratePingKey } from "@/features/reports/api";
import type { Workspace } from "@/features/reports/types";

const PING_KEY_NOTE =
  "This key is the middle of a slug URL. Regenerating it replaces those URLs. A monitor's own ping URL stays the same.";

export function PingKeySection() {
  const { state, replace, retry } = useClientResource(getWorkspace);

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold text-text">Ping key</h2>
        <p className="mt-1 text-sm leading-6 text-text-muted">{PING_KEY_NOTE}</p>
      </div>
      {state.status === "loading" ? <LoadingSkeleton label="Loading ping key" rows={2} /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? (
        <PingKeyPanel
          workspace={state.data}
          onWorkspace={(workspace) => {
            replace({ status: "ready", data: workspace });
          }}
        />
      ) : null}
    </section>
  );
}

function PingKeyPanel({
  workspace,
  onWorkspace,
}: {
  workspace: Workspace;
  onWorkspace: (workspace: Workspace) => void;
}) {
  const pendingRef = useRef(false);
  const [pending, setPending] = useState<"generate" | "regenerate" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const key = workspace.ping_key;

  useLayoutEffect(() => {
    return () => {
      pendingRef.current = false;
    };
  }, []);

  async function refreshWorkspace() {
    try {
      onWorkspace(await getWorkspace());
    } catch {
      // The action's own message stays on the page.
    }
  }

  async function generate() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("generate");
    setError(null);
    try {
      onWorkspace(await generatePingKey());
    } catch (caught) {
      setError(messageOf(caught, "Could not generate a ping key."));
      if (caught instanceof ApiError && caught.status === 409) await refreshWorkspace();
    } finally {
      pendingRef.current = false;
      setPending(null);
    }
  }

  async function regenerate() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("regenerate");
    setError(null);
    try {
      onWorkspace(await regeneratePingKey());
      setConfirmOpen(false);
    } catch (caught) {
      setError(messageOf(caught, "Could not regenerate the ping key."));
      setConfirmOpen(false);
      if (caught instanceof ApiError && caught.status === 404) await refreshWorkspace();
    } finally {
      pendingRef.current = false;
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
        {error ? (
          <p role="alert" className="text-sm leading-6 text-text">
            {error}
          </p>
        ) : null}
        {key ? (
          <CodeRow
            label="Ping key"
            code={key}
            appearance="light"
            action={
              <Button
                type="button"
                variant="secondary"
                size="small"
                disabled={pending !== null}
                onClick={() => setConfirmOpen(true)}
              >
                Regenerate
              </Button>
            }
          />
        ) : (
          <div className="flex min-w-0 items-center justify-between gap-3">
            <p className="text-sm leading-6 text-text-muted">
              No ping key yet. Slug URLs stay off until you generate one.
            </p>
            <Button
              type="button"
              size="small"
              className="shrink-0"
              pending={pending === "generate"}
              pendingLabel="Generating"
              disabled={pending !== null}
              onClick={() => {
                void generate();
              }}
            >
              Generate
            </Button>
          </div>
        )}
        <ConfirmDialog
          open={confirmOpen}
          title="Regenerate the ping key?"
          description="Every slug URL changes. A monitor's own ping URL stays the same."
          confirmLabel="Regenerate ping key"
          pendingLabel="Regenerating"
          pending={pending === "regenerate"}
          onConfirm={() => {
            void regenerate();
          }}
          onClose={() => {
            if (pending !== "regenerate") setConfirmOpen(false);
          }}
        />
    </div>
  );
}
