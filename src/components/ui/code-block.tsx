"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";

function copyWithSelection(code: string) {
  const area = document.createElement("textarea");
  area.value = code;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  if (!copied) throw new Error("copy failed");
}

export function CodeBlock({
  label,
  code,
  note,
  compact = false,
  onCopied,
}: {
  label: string;
  code: string;
  note?: string;
  compact?: boolean;
  onCopied?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function onCopy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        copyWithSelection(code);
      }
      setCopied(true);
      setError(null);
      onCopied?.();
    } catch {
      try {
        copyWithSelection(code);
        setCopied(true);
        setError(null);
        onCopied?.();
      } catch {
        setCopied(false);
        setError("Could not copy. Select the text and copy it manually.");
      }
    }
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
          "max-w-full overflow-x-auto rounded-lg bg-code-bg font-mono text-[13px] leading-6 text-code-text",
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
      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium text-text">
          {error}
        </p>
      ) : null}
    </figure>
  );
}
