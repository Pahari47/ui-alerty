import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, CircleDashed, CirclePause, type LucideIcon } from "lucide-react";
import { cx } from "@/components/ui/cx";

export type StatusTone = "up" | "down" | "new" | "paused";

const toneIcon: Record<StatusTone, LucideIcon> = {
  up: CircleCheck,
  down: CircleAlert,
  new: CircleDashed,
  paused: CirclePause,
};

const toneClass: Record<StatusTone, string> = {
  up: "text-up",
  down: "text-down",
  new: "text-warning",
  paused: "text-pending",
};

export const statusDotClass: Record<StatusTone, string> = {
  up: "bg-up",
  down: "bg-down",
  new: "bg-warning",
  paused: "bg-pending",
};

export function StatusIndicator({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  const Icon = toneIcon[tone];
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-sm font-medium", toneClass[tone])}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.75} />
      {children}
    </span>
  );
}

export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return <StatusIndicator tone={tone}>{children}</StatusIndicator>;
}
