"use client";

import { useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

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

  useLayoutEffect(() => {
    return () => {
      setOpen(false);
    };
  }, []);

  function close() {
    if (pending) return;
    setOpen(false);
  }

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        disabled={disabled || pending}
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      <Dialog
        open={open}
        title={question}
        onClose={close}
        dismissible={!pending}
        initialFocus="cancel"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            className="w-full sm:w-auto"
            data-dialog-initial
            disabled={pending}
            onClick={close}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="w-full sm:w-auto"
            pending={pending}
            pendingLabel={pendingLabel}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
