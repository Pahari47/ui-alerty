"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CodeRow } from "@/components/ui/code-row";
import { copyText } from "@/components/ui/copy-text";
import { cx } from "@/components/ui/cx";
import { useToast } from "@/components/ui/toast";

export function CodeBlock({
  label,
  code,
  note,
  compact = false,
  wrap = false,
  surface,
  onCopied,
}: {
  label: string;
  code: string;
  note?: string;
  compact?: boolean;
  wrap?: boolean;
  surface?: "docs";
  onCopied?: () => void;
}) {
  const notify = useToast();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function onCopy() {
    try {
      await copyText(code);
      setCopied(true);
      onCopied?.();
    } catch {
      setCopied(false);
      notify?.error("Could not copy. Select the text and copy it manually.");
    }
  }

  if (compact) {
    return (
      <div className="flex min-w-0 flex-col gap-2">
        <CodeRow label={label} code={code} onCopied={onCopied} />
        {note ? <p className="max-w-[65ch] text-sm leading-6 text-text-muted">{note}</p> : null}
      </div>
    );
  }

  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs font-medium tracking-wide text-text-muted uppercase">{label}</span>
        <Button
          type="button"
          variant="secondary"
          className="w-full sm:w-auto"
          aria-label={copied ? `Copied ${label}` : `Copy ${label}`}
          onClick={() => {
            void onCopy();
          }}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </figcaption>
      <pre
        className={cx(
          "max-w-full rounded-lg font-mono text-[13px] leading-6",
          surface === "docs"
            ? "border border-docs-code-border bg-docs-code-bg text-docs-code-text"
            : "bg-code-bg text-code-text",
          wrap ? "whitespace-pre-wrap [overflow-wrap:anywhere]" : "overflow-x-auto",
          compact ? "px-3 py-2" : "px-4 py-3",
        )}
      >
        <code>{code}</code>
      </pre>
      {note ? <p className="mt-2 text-sm leading-6 text-text-muted">{note}</p> : null}
      {copied ? (
        <p role={onCopied ? undefined : "status"} className="mt-2 text-sm font-medium text-text">
          Copied
        </p>
      ) : null}
    </figure>
  );
}
