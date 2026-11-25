"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { fieldLabelClass } from "@/components/ui/form-field";

export function DataTable({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full border-collapse text-left text-sm" aria-label={label}>
        {children}
      </table>
    </div>
  );
}

export function DataTableHeader({ children }: { children: ReactNode }) {
  return <thead className="border-b border-border">{children}</thead>;
}

export function DataTableBody({ children }: { children: ReactNode }) {
  return <tbody>{children}</tbody>;
}

export function DataTableHead({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <th scope="col" className={cx("h-9 px-4 text-left align-middle font-medium whitespace-nowrap", fieldLabelClass, className)}>
      {children}
    </th>
  );
}

export function DataTableRow({ children }: { children: ReactNode }) {
  return (
    <tr className="group/row relative border-b border-border transition-colors duration-150 last:border-b-0 hover:bg-surface-muted focus-within:bg-surface-muted">
      {children}
    </tr>
  );
}

export function DataTableLink({ href, label }: { href: string; label: string }) {
  return <Link href={href} aria-label={label} className="absolute inset-0 z-10" />;
}

export function RowChevron() {
  return (
    <ChevronRight
      aria-hidden="true"
      className="size-4 text-text-subtle opacity-0 transition-opacity duration-150 group-hover/row:opacity-100 group-focus-within/row:opacity-100"
      strokeWidth={1.75}
    />
  );
}

export function DataTableCell({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={cx("px-4 py-3 align-middle text-text", className)}>{children}</td>;
}

export function DataTableGroup({
  title,
  count,
  open,
  onToggle,
  colSpan,
}: {
  title: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  colSpan: number;
}) {
  const countLabel = count === 1 ? "1 monitor" : `${count} monitors`;
  return (
    <tr className="border-b border-border bg-surface-muted/70">
      <th scope="rowgroup" colSpan={colSpan} className="px-2 py-1 text-left font-normal">
        <button
          type="button"
          className="flex min-h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left"
          aria-expanded={open}
          onClick={onToggle}
        >
          <ChevronRight
            aria-hidden="true"
            className={cx("size-3.5 shrink-0 text-text-subtle", open && "rotate-90")}
            strokeWidth={1.75}
          />
          <span className="text-xs font-medium tracking-wide text-text-muted uppercase">{title}</span>
          <span className="text-xs text-text-subtle tabular-nums">{countLabel}</span>
        </button>
      </th>
    </tr>
  );
}
