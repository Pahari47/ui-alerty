"use client";

import { useId, type ReactNode } from "react";
import { primaryButtonClass } from "@/features/auth/classes";

export function PageSection({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="mx-auto flex w-full min-w-0 max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10"
    >
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow}
        <h2 id={titleId} className="break-words text-2xl font-semibold text-ink">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

export function LoadingNote({ label }: { label: string }) {
  return (
    <p role="status" aria-busy="true" className="text-base text-ink/80">
      {label}
    </p>
  );
}

export function ErrorNote({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="max-w-md rounded-2xl border border-ink/15 px-5 py-6">
      <p role="alert" className="text-base text-ink">
        {message}
      </p>
      <button type="button" className={`${primaryButtonClass} mt-4`} onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm font-medium text-ink">
      {message}
    </p>
  );
}
