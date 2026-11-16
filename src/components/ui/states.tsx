"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function LoadingSkeleton({ label, rows = 5 }: { label: string; rows?: number }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-2">
      <p role="status" className="sr-only">
        {label}
      </p>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="rounded-lg border border-line bg-card px-4 py-3">
          <div className="h-3 w-40 max-w-full rounded-sm bg-ink/10" />
          <div className="mt-3 h-3 w-64 max-w-full rounded-sm bg-ink/5" />
        </div>
      ))}
    </div>
  );
}

export function LoadingNote({ label }: { label: string }) {
  return <LoadingSkeleton label={label} />;
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="max-w-lg rounded-lg border border-line bg-card px-5 py-6">
      <p role="alert" className="text-sm leading-6 text-ink">
        {message}
      </p>
      <Button type="button" className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function ErrorNote({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return <ErrorState message={message} onRetry={onRetry} />;
}

export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm font-medium text-ink">
      {message}
    </p>
  );
}

export function PageSection({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow}
        <h1 className="text-2xl font-semibold tracking-tight break-words text-ink">{title}</h1>
      </div>
      {children}
    </section>
  );
}
