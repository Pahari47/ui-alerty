import type { ComponentProps } from "react";
import { cx } from "@/components/ui/cx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";

const base =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-base font-bold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-blaze text-paper hover:bg-blaze/90 active:bg-blaze/80",
  secondary: "border border-line bg-card text-ink hover:bg-ink/5 active:bg-ink/10",
  ghost: "bg-transparent text-ink hover:bg-ink/5 active:bg-ink/10",
  destructive: "border border-down/30 bg-card text-down hover:bg-down/10 active:bg-down/15",
};

export function buttonClass(variant: ButtonVariant = "primary", className?: string): string {
  return cx(base, variants[variant], className);
}

export function Button({
  variant = "primary",
  pending = false,
  pendingLabel,
  className,
  disabled,
  children,
  type = "button",
  ...rest
}: ComponentProps<"button"> & {
  variant?: ButtonVariant;
  pending?: boolean;
  pendingLabel?: string;
}) {
  return (
    <button
      {...rest}
      type={type}
      className={buttonClass(variant, className)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
