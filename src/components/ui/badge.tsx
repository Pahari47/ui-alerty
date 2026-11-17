import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex max-w-full items-center rounded-md border border-border bg-surface px-1.5 py-0.5 text-xs font-medium break-words text-text",
        className,
      )}
    >
      {children}
    </span>
  );
}
