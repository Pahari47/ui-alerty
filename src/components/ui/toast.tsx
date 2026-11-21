"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { Check, CircleAlert } from "lucide-react";
import { cx } from "@/components/ui/cx";
import { Toaster, toast as pushToast } from "@/components/ui/sonner";

type ToastTone = "success" | "error";

export type Notify = {
  (message: string): void;
  error: (message: string) => void;
};

const ToastContext = createContext<Notify | null>(null);

export function useToast(): Notify | null {
  return useContext(ToastContext);
}

function StatusToast({ tone, message }: { tone: ToastTone; message: string }) {
  const error = tone === "error";
  return (
    <div
      role={error ? "alert" : "status"}
      className="flex w-full items-stretch overflow-hidden rounded-lg border border-border bg-surface text-text shadow-md"
    >
      <span aria-hidden="true" className={cx("w-0.5 shrink-0", error ? "bg-down" : "bg-up")} />
      <span className="flex min-w-0 flex-1 items-start gap-2 py-2 pr-3 pl-2.5">
        <span
          className={cx(
            "mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-sm",
            error ? "bg-down-soft text-down" : "bg-up-soft text-up",
          )}
        >
          {error ? (
            <CircleAlert aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          ) : (
            <Check aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          )}
        </span>
        <span className="min-w-0 text-sm leading-5">{message}</span>
      </span>
    </div>
  );
}

function show(tone: ToastTone, message: string, id?: string) {
  const text = message.trim();
  if (!text) return;
  pushToast.custom(() => <StatusToast tone={tone} message={text} />, {
    id,
    duration: 4000,
    unstyled: true,
  });
}

/** One bottom-right toast for a 429. Repeat hits replace it instead of stacking. */
export function notifyRateLimit(message = "Too many requests") {
  show("error", message, "rate-limit");
}

function createNotify(): Notify {
  const notify = (message: string) => {
    show("success", message);
  };
  return Object.assign(notify, {
    error(message: string) {
      show("error", message);
    },
  });
}

/** Toasts a form-level API failure. Messages tied to a named input stay on that field. */
export function notifyFormError(
  notify: Notify | null,
  form: string | null,
  fields?: object | null,
  fallback?: string,
) {
  if (form && form.trim().length > 0) {
    notify?.error(form);
    return;
  }
  const named = fields
    ? Object.values(fields as Record<string, unknown>).some(
        (value) => typeof value === "string" && value.trim().length > 0,
      )
    : false;
  if (!named && fallback) notify?.error(fallback);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const notify = useMemo(() => createNotify(), []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <Toaster />
    </ToastContext.Provider>
  );
}
