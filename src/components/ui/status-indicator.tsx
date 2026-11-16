import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export type StatusTone = "up" | "down" | "new" | "paused";

export const statusDotClass: Record<StatusTone, string> = {
  up: "bg-up",
  down: "bg-down",
  new: "bg-new",
  paused: "bg-paused/45",
};

export function StatusIndicator({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink">
      <span aria-hidden="true" className={cx("size-1.5 shrink-0 rounded-full", statusDotClass[tone])} />
      {children}
    </span>
  );
}
