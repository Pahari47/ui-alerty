import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export function StatBlock({
  label,
  value,
  onClick,
  pressed = false,
}: {
  label: ReactNode;
  value: ReactNode;
  onClick?: () => void;
  pressed?: boolean;
}) {
  const body = (
    <>
      <span className="text-xs font-medium tracking-wide text-text-muted uppercase">{label}</span>
      <span className="text-xl font-semibold break-words text-text tabular-nums">{value}</span>
    </>
  );

  if (!onClick) {
    return <div className="flex min-w-0 flex-col items-start gap-1">{body}</div>;
  }

  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cx(
        "flex min-h-11 min-w-16 cursor-pointer flex-col items-start gap-1 rounded-md px-1 text-left transition-colors duration-150 hover:bg-surface-muted",
        pressed && "bg-surface-muted",
      )}
      onClick={onClick}
    >
      {body}
    </button>
  );
}
