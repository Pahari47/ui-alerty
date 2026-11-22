import type { ComponentProps } from "react";
import { cx } from "@/components/ui/cx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive" | "confirm" | "danger";
export type ButtonSize = "default" | "small";

const base =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60";

const sizes: Record<ButtonSize, string> = {
  default: "min-h-11 px-3 sm:min-h-9",
  small: "min-h-8 px-2.5",
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-hover",
  secondary:
    "border border-border bg-surface text-text hover:bg-surface-muted active:bg-surface-muted",
  ghost: "bg-transparent text-text hover:bg-surface-muted active:bg-surface-muted",
  destructive:
    "border border-border-strong bg-surface text-text hover:bg-surface-muted active:bg-surface-muted",
  confirm:
    "bg-accent-soft text-brand-text hover:bg-[color-mix(in_srgb,var(--color-accent)_12%,var(--color-accent-soft))] active:bg-[color-mix(in_srgb,var(--color-accent)_16%,var(--color-accent-soft))]",
  danger:
    "bg-down-soft text-danger-on-soft hover:bg-[color-mix(in_srgb,var(--color-down)_8%,var(--color-down-soft))] active:bg-[color-mix(in_srgb,var(--color-down)_10%,var(--color-down-soft))]",
};

export function buttonClass(
  variant: ButtonVariant = "primary",
  className?: string,
  size: ButtonSize = "default",
): string {
  return cx(base, sizes[size], variants[variant], className);
}

export function Button({
  variant = "primary",
  size = "default",
  pending = false,
  pendingLabel,
  className,
  disabled,
  children,
  type = "button",
  ...rest
}: ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pending?: boolean;
  pendingLabel?: string;
}) {
  return (
    <button
      {...rest}
      type={type}
      className={buttonClass(variant, className, size)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
