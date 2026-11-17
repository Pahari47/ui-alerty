import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

export const fieldLabelClass = "text-xs font-medium tracking-wide text-text-muted uppercase";

export function fieldDescribedBy(id: string, hint?: ReactNode, error?: string): string | undefined {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(
    (item) => item !== null,
  );
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-2 text-sm font-medium text-text">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-down" strokeWidth={1.75} />
      <span>{error}</span>
    </p>
  );
}

export function FormField({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className={fieldLabelClass}>
        {label}
      </Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="max-w-[65ch] text-sm leading-5 text-text-muted">
          {hint}
        </p>
      ) : null}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}
