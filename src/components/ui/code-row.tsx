"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { copyText } from "@/components/ui/copy-text";

export function CodeRow({
  label,
  code,
  onCopied,
}: {
  label: string;
  code: string;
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
      await copyText(code);
      setCopied(true);
      setError(null);
      onCopied?.();
    } catch {
      setCopied(false);
      setError("Could not copy. Select the text and copy it manually.");
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
      <span className="shrink-0 text-xs font-medium tracking-wide text-text-muted uppercase">{label}</span>
      <code className="min-w-0 flex-1 truncate rounded-md bg-code-bg px-3 py-2 font-mono text-[13px] leading-5 text-code-text" title={code}>
        {code}
      </code>
      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          aria-label={copied ? `Copied ${label}` : `Copy ${label}`}
          onClick={() => {
            void onCopy();
          }}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
        {copied ? (
          <span role={onCopied ? undefined : "status"} className="text-sm font-medium text-text">
            Copied
          </span>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-text sm:basis-full">
          {error}
        </p>
      ) : null}
    </div>
  );
}
