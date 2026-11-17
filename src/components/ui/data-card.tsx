import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("min-w-0 rounded-lg border border-border bg-surface", className)}>{children}</div>
  );
}

export function DataCard({ children, className }: { children: ReactNode; className?: string }) {
  return <Panel className={className}>{children}</Panel>;
}
