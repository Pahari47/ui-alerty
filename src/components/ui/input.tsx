import type { ComponentProps } from "react";
import { cx } from "@/components/ui/cx";

export const controlClass =
  "min-h-11 w-full rounded-md border border-border bg-surface px-3 text-base text-text transition-colors duration-150 placeholder:text-text-subtle disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-text sm:min-h-9";

export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return <input type={type} className={cx(controlClass, className)} {...props} />;
}
