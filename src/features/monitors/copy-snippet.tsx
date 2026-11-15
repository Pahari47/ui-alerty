"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { secondaryButtonClass } from "@/features/auth/classes";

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

export function CopySnippet({
  label,
  code,
  note,
  compact = false,
}: {
  label: string;
  code: string;
  note?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    return () => {
      setCopied(false);
    };
  }, []);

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
    } catch {
      try {
        copyWithSelection(code);
        setCopied(true);
        setError(null);
      } catch {
        setCopied(false);
        setError("Could not copy. Select the command and copy it manually.");
      }
    }
  }

  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span className={compact ? "text-sm font-bold text-ink" : "text-base font-bold text-ink"}>
          {label}
        </span>
        <button
          type="button"
          className={`${secondaryButtonClass} w-full sm:w-auto`}
          aria-label={copied ? `Copied ${label}` : `Copy ${label}`}
          onClick={() => {
            void onCopy();
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      <pre
        className={`max-w-full overflow-x-auto rounded-lg bg-ink font-mono text-sm leading-6 text-paper ${
          compact ? "px-3 py-2" : "px-4 py-3"
        }`}
      >
        <code>{code}</code>
      </pre>
      {note ? <p className="mt-2 text-base text-ink">{note}</p> : null}
      {copied ? (
        <p role="status" className="mt-2 text-sm font-medium text-ink">
          Copied
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium text-ink">
          {error}
        </p>
      ) : null}
    </figure>
  );
}
