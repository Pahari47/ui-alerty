import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface px-6 py-10">
      <h2 className="text-xl font-semibold text-text">{title}</h2>
      <p className="mt-2 max-w-[65ch] text-sm leading-6 text-text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
