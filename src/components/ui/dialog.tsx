"use client";

import { useId, type ReactNode } from "react";
import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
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
  const titleId = useId();
  const descriptionId = useId();

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && dismissible) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-text/40 motion-safe:transition-opacity motion-safe:duration-150" />
        <DialogPrimitive.Content
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
          className="fixed top-1/2 left-1/2 z-50 max-h-[min(40rem,calc(100dvh-2rem))] w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-border bg-surface text-text shadow-md"
          onOpenAutoFocus={(event) => {
            const root = event.currentTarget as HTMLElement;
            const selector =
              initialFocus === "field"
                ? "input:not([type='hidden']):not([disabled]), select:not([disabled]), textarea:not([disabled])"
                : "[data-dialog-initial]";
            const target = root.querySelector<HTMLElement>(selector);
            if (!target) return;
            event.preventDefault();
            target.focus();
          }}
          onEscapeKeyDown={(event) => {
            if (!dismissible) event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            if (!dismissible) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (!dismissible) event.preventDefault();
          }}
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-border bg-surface px-5 py-4">
            <div className="min-w-0">
              <DialogPrimitive.Title id={titleId} className="text-base font-semibold text-text">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description
                  id={descriptionId}
                  className="mt-1 text-sm leading-6 text-text-muted"
                >
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <IconButton label="Close" disabled={!dismissible} onClick={onClose}>
              <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </IconButton>
          </div>
          <div className="px-5 py-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
