"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CodeRow } from "@/components/ui/code-row";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/data-card";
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
    <>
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
    </>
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
    <Panel>
      <PanelHeader title="Ping key" description={PING_KEY_NOTE} />
      <PanelBody className="flex flex-col gap-4">
        {key ? (
          <CodeRow label="Ping key" code={key} appearance="light" />
        ) : (
          <p className="text-sm leading-6 text-text-muted">No ping key yet. Slug URLs stay off until you generate one.</p>
        )}
        {error ? (
          <p role="alert" className="text-sm leading-6 text-text">
            {error}
          </p>
        ) : null}
        {key ? (
          <Button
            type="button"
            variant="secondary"
            className="w-full sm:w-auto"
            disabled={pending !== null}
            onClick={() => setConfirmOpen(true)}
          >
            Regenerate
          </Button>
        ) : (
          <Button
            type="button"
            className="w-full sm:w-auto"
            pending={pending === "generate"}
            pendingLabel="Generating"
            disabled={pending !== null}
            onClick={() => {
              void generate();
            }}
          >
            Generate
          </Button>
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
      </PanelBody>
    </Panel>
  );
}
