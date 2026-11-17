"use client";

import { useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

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
      <ConfirmDialog
        open={open}
        title={question}
        confirmLabel={confirmLabel}
        pendingLabel={pendingLabel}
        pending={pending}
        onConfirm={onConfirm}
        onClose={close}
      />
    </>
  );
}
