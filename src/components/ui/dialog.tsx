"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";

export function Dialog({
  open,
  title,
  description,
  onClose,
  children,
  initialFocus = "cancel",
  dismissible = true,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  initialFocus?: "field" | "cancel";
  dismissible?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) dialog.showModal();
      const selector =
        initialFocus === "field"
          ? "input:not([type='hidden']):not([disabled]), select:not([disabled]), textarea:not([disabled])"
          : "[data-dialog-initial]";
      dialog.querySelector<HTMLElement>(selector)?.focus();
      return;
    }

    if (dialog.open) dialog.close();
  }, [open, initialFocus]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className="m-auto max-h-[min(40rem,calc(100dvh-2rem))] w-[min(32rem,calc(100vw-2rem))] max-w-lg overflow-y-auto rounded-lg border border-line bg-card p-0 text-ink"
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onCloseRef.current();
      }}
      onClose={() => {
        if (open) onCloseRef.current();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && dismissible) onCloseRef.current();
      }}
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-card px-5 py-4">
        <div className="min-w-0">
          <h2 id={titleId} className="text-base font-semibold text-ink">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="mt-1 text-sm leading-6 text-muted">
              {description}
            </p>
          ) : null}
        </div>
        <IconButton label="Close" data-dialog-close disabled={!dismissible} onClick={onClose}>
          <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </IconButton>
      </div>
      <div className="px-5 py-4">{children}</div>
    </dialog>
  );
}
