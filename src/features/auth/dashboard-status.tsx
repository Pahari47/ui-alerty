"use client";

import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardStatus({
  status,
  message,
  onRetry,
}: {
  status: "loading" | "error";
  message?: string;
  onRetry?: () => void;
}) {
  const router = useRouter();

  if (status === "loading") {
    return (
      <div aria-busy="true" className="min-h-screen bg-bg">
        <p role="status" className="sr-only">
          Loading your workspace
        </p>
        <div className="flex h-14 items-center gap-3 border-b border-border px-4 md:hidden">
          <Skeleton className="size-8" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="md:flex">
          <div className="hidden w-60 shrink-0 border-r border-border bg-surface-muted p-4 md:block md:min-h-screen">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-6 h-3 w-16" />
            <div className="mt-4 flex flex-col gap-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          </div>
          <div className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="mt-3 h-4 w-72 max-w-full" />
            <div className="mt-8 overflow-hidden rounded-lg border border-border bg-surface">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="flex items-center gap-4 border-b border-border px-4 py-3 last:border-b-0">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="ml-auto hidden h-3 w-24 sm:block" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-md">
        <h1 className="text-page font-semibold text-text">Could not open your workspace</h1>
        <p role="alert" className="mt-3 flex items-start gap-2 text-sm leading-6 text-text">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-down" strokeWidth={1.75} />
          <span>{message ?? "Something went wrong. Try again."}</span>
        </p>
        <Button
          type="button"
          className="mt-6"
          onClick={() => {
            if (onRetry) onRetry();
            else router.refresh();
          }}
        >
          Try again
        </Button>
      </div>
    </main>
  );
}
