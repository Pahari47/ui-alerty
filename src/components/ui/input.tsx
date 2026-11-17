import type { ComponentProps } from "react";
import { cx } from "@/components/ui/cx";

export const controlClass =
  "min-h-11 w-full rounded-md border border-border bg-surface px-3 text-base text-text transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-text sm:min-h-9";

const placeholderToneClass = {
  default: "placeholder:text-text-subtle",
  quiet: "placeholder:text-text-subtle/60",
} as const;

export function Input({
  className,
  type = "text",
  placeholderTone = "default",
  ...props
}: ComponentProps<"input"> & {
  placeholderTone?: keyof typeof placeholderToneClass;
}) {
  return (
    <input
      type={type}
      className={cx(controlClass, placeholderToneClass[placeholderTone], className)}
      {...props}
    />
  );
}
