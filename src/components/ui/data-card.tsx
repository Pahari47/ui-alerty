import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cx("min-w-0 rounded-lg border border-border bg-surface", className)}>{children}</section>
  );
}

export function PanelHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
      <div className="min-w-0">
        <h2 className="text-xl font-semibold text-text">{title}</h2>
        {description ? <p className="mt-1 max-w-[65ch] text-sm leading-6 text-text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function PanelBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("px-4 py-4 sm:px-5", className)}>{children}</div>;
}

export function PanelFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <footer className={cx("flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-3 sm:px-5", className)}>
      {children}
    </footer>
  );
}

export function DataCard({ children, className }: { children: ReactNode; className?: string }) {
  return <Panel className={className}>{children}</Panel>;
}
