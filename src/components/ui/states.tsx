"use client";

import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingSkeleton({ label, rows = 5 }: { label: string; rows?: number }) {
  return (
    <div aria-busy="true" className="overflow-hidden rounded-lg border border-border bg-surface">
      <p role="status" className="sr-only">
        {label}
      </p>
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 border-b border-border px-4 py-3 last:border-b-0"
        >
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-40 max-w-[40%]" />
          <Skeleton className="ml-auto hidden h-3 w-24 sm:block" />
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
    <div className="max-w-lg rounded-lg border border-border bg-surface px-5 py-6">
      <p role="alert" className="flex items-start gap-2 text-sm leading-6 text-text">
        <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-down" strokeWidth={1.75} />
        <span>{message}</span>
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
    <p role="alert" className="flex items-start gap-2 text-sm font-medium text-text">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-down" strokeWidth={1.75} />
      <span>{message}</span>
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
    <section className="mx-auto flex w-full min-w-0 max-w-[1200px] flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow}
        <h1 className="text-page font-semibold tracking-tight break-words text-text">{title}</h1>
      </div>
      {children}
    </section>
  );
}
