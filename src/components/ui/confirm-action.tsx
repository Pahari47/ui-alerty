"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { primaryButtonClass, secondaryButtonClass } from "@/features/auth/classes";

export function ConfirmAction({
  label,
  question,
  confirmLabel,
  pendingLabel,
  pending,
  disabled = false,
  onConfirm,
}: {
  label: string;
  question: string;
  confirmLabel: string;
  pendingLabel: string;
  pending: boolean;
  disabled?: boolean;
  onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    return () => {
      setOpen(false);
    };
  }, []);

  useEffect(() => {
    if (open) cancelRef.current?.focus();
  }, [open]);

  if (open) {
    return (
      <div
        role="group"
        aria-label={question}
        className="flex max-w-xl flex-col gap-3 rounded-xl border border-ink/15 p-3"
      >
        <p className="text-base text-ink">{question}</p>
        <button
          type="button"
          className={primaryButtonClass}
          disabled={pending}
          aria-busy={pending}
          onClick={onConfirm}
        >
          {pending ? pendingLabel : confirmLabel}
        </button>
        <button
          ref={cancelRef}
          type="button"
          className={`${secondaryButtonClass} w-full`}
          disabled={pending}
          onClick={() => setOpen(false)}
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={`${secondaryButtonClass} w-full sm:w-auto`}
      disabled={disabled || pending}
      onClick={() => setOpen(true)}
    >
      {label}
    </button>
  );
}
