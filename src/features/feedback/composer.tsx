"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { FieldError } from "@/components/ui/form-field";
import { controlClass } from "@/components/ui/input";
import { messageOf } from "@/lib/use-client-resource";
import { sendFeedback } from "@/features/feedback/api";

const MAX_LENGTH = 4000;
const SENT_MS = 3000;

export function FeedbackComposer() {
  const composerId = useId();
  const fieldId = useId();
  const countId = useId();
  const errorId = useId();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const sending = useRef(false);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  const trimmed = message.trim();
  const over = trimmed.length > MAX_LENGTH;
  const canSend = trimmed.length > 0 && !over && !pending;
  const label = sent ? "Sent" : "Feedback";

  useLayoutEffect(() => {
    if (open) {
      textRef.current?.focus();
    } else if (wasOpen.current) {
      buttonRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.stopPropagation();
      setOpen(false);
    }

    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [open]);

  useEffect(() => {
    if (!sent) return;
    const timer = window.setTimeout(() => setSent(false), SENT_MS);
    return () => window.clearTimeout(timer);
  }, [sent]);

  async function submit() {
    const next = message.trim();
    if (sending.current || next.length === 0 || next.length > MAX_LENGTH) return;
    sending.current = true;
    setPending(true);
    setError(null);
    try {
      await sendFeedback(next);
      setMessage("");
      setError(null);
      setSent(true);
      setOpen(false);
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <div className="relative">
      {open ? (
        <form
          id={composerId}
          className={cx(
            "mb-2 flex min-w-0 flex-col gap-2",
            "md:group-data-[collapsed=true]/sidebar:absolute md:group-data-[collapsed=true]/sidebar:bottom-0 md:group-data-[collapsed=true]/sidebar:left-full md:group-data-[collapsed=true]/sidebar:z-50 md:group-data-[collapsed=true]/sidebar:mb-0 md:group-data-[collapsed=true]/sidebar:ml-2 md:group-data-[collapsed=true]/sidebar:w-60 md:group-data-[collapsed=true]/sidebar:rounded-md md:group-data-[collapsed=true]/sidebar:border md:group-data-[collapsed=true]/sidebar:border-border md:group-data-[collapsed=true]/sidebar:bg-surface md:group-data-[collapsed=true]/sidebar:p-2 md:group-data-[collapsed=true]/sidebar:shadow-md",
          )}
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <textarea
            ref={textRef}
            id={fieldId}
            value={message}
            rows={3}
            disabled={pending}
            autoComplete="off"
            placeholder="What should we know?"
            aria-label="Feedback"
            aria-invalid={error || over ? true : undefined}
            aria-describedby={error ? `${countId} ${errorId}` : countId}
            className={cx(
              controlClass,
              "min-w-0 resize-none py-2 leading-6 placeholder:text-placeholder",
            )}
            onChange={(event) => {
              setMessage(event.target.value);
              if (error) setError(null);
            }}
          />
          <FieldError id={errorId} error={error ?? undefined} />
          <div className="flex items-center justify-between gap-2">
            <p
              id={countId}
              className={cx(
                "text-xs tabular-nums",
                over ? "text-down" : "text-text-muted",
              )}
            >
              <span className="sr-only">Character count </span>
              {message.length} / {MAX_LENGTH}
            </p>
            <Button type="submit" disabled={!canSend} pending={pending} pendingLabel="Sending">
              Send
            </Button>
          </div>
        </form>
      ) : null}
      <button
        ref={buttonRef}
        type="button"
        className="group/feedback relative flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-sm font-medium text-text-muted transition-colors duration-150 hover:bg-border hover:text-text-subtle md:group-data-[collapsed=true]/sidebar:justify-center md:group-data-[collapsed=true]/sidebar:px-0"
        aria-expanded={open}
        aria-controls={open ? composerId : undefined}
        onClick={() => {
          setSent(false);
          setOpen((value) => !value);
        }}
      >
        <MessageSquare aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.75} />
        <span aria-live="polite" className="md:group-data-[collapsed=true]/sidebar:sr-only">
          {label}
        </span>
        <span
          aria-hidden="true"
          className={cx(
            "pointer-events-none absolute top-1/2 left-full z-50 ml-2 hidden -translate-y-1/2 rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium whitespace-nowrap text-text opacity-0 shadow-md transition-opacity duration-150",
            !open && "md:group-data-[collapsed=true]/sidebar:block",
            !open &&
              "md:group-hover/feedback:opacity-100 md:group-focus-visible/feedback:opacity-100",
            sent && !open && "md:group-data-[collapsed=true]/sidebar:opacity-100",
          )}
        >
          {label}
        </span>
      </button>
    </div>
  );
}
