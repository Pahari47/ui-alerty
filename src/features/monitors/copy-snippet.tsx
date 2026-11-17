"use client";

import { CodeBlock } from "@/components/ui/code-block";

export function CopySnippet({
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
  return <CodeBlock label={label} code={code} note={note} compact={compact} onCopied={onCopied} />;
}
