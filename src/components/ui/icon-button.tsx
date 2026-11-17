import type { ComponentProps } from "react";
import { cx } from "@/components/ui/cx";

export function IconButton({
  label,
  className,
  type = "button",
  children,
  ...rest
}: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      className={cx(
        "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-text transition-colors duration-150 hover:bg-surface-muted active:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    >
      {children}
    </button>
  );
}
