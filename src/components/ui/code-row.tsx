"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copyText } from "@/components/ui/copy-text";
import { IconButton } from "@/components/ui/icon-button";
import { useToast } from "@/components/ui/toast";

export function CodeRow({
  label,
  code,
  appearance = "dark",
  scroll = false,
  onCopied,
  action,
}: {
  label: string;
  code: string;
  appearance?: "dark" | "light";
  /** Keep the value on one line and scroll it sideways. Copy stays outside. */
  scroll?: boolean;
  onCopied?: () => void;
  action?: ReactNode;
}) {
  const notify = useToast();
  const [copied, setCopied] = useState(false);
  const light = appearance === "light";
  const copyName = light
    ? copied
      ? `Copied ${label.toLowerCase()}`
      : `Copy ${label.toLowerCase()}`
    : copied
      ? `Copied ${label}`
      : `Copy ${label}`;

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

  const fieldClass = scroll
    ? light
      ? "block min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-md border border-border bg-surface-muted px-3 py-2 font-mono text-[13px] leading-5 text-text"
      : "block min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-md bg-code-bg px-3 py-2 font-mono text-[13px] leading-5 text-code-text"
    : light
      ? "min-w-0 flex-1 truncate rounded-md border border-border bg-surface-muted px-3 py-2 font-mono text-[13px] leading-5 text-text"
      : "min-w-0 flex-1 truncate rounded-md bg-code-bg px-3 py-2 font-mono text-[13px] leading-5 text-code-text";

  return (
    <div
      className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center"
    >
      <span className="shrink-0 text-xs font-medium tracking-wide text-text-muted uppercase">
        {label}
      </span>
      <code className={fieldClass} {...(scroll ? {} : { title: code })}>
        {code}
      </code>
      <div className="flex shrink-0 items-center gap-2">
        {light ? (
          <IconButton
            label={copyName}
            className="border border-border bg-surface sm:size-9"
            onClick={() => {
              void onCopy();
            }}
          >
            {copied ? (
              <Check aria-hidden="true" className="size-4" strokeWidth={1.75} />
            ) : (
              <Copy aria-hidden="true" className="size-4" strokeWidth={1.75} />
            )}
          </IconButton>
        ) : (
          <Button
            type="button"
            variant="secondary"
            aria-label={copyName}
            onClick={() => {
              void onCopy();
            }}
          >
            {copied ? "Copied" : "Copy"}
          </Button>
        )}
        {copied ? (
          <span role={onCopied ? undefined : "status"} className="text-sm font-medium text-text">
            Copied
          </span>
        ) : null}
        {action}
      </div>
    </div>
  );
}
