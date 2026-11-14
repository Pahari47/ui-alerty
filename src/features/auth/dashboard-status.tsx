"use client";

import { useRouter } from "next/navigation";
import { primaryButtonClass } from "@/features/auth/classes";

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
      <main
        aria-busy="true"
        className="flex min-h-screen items-center justify-center px-4"
      >
        <p role="status" className="text-base text-ink/80">
          Loading your workspace
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md text-center">
        <h1 className="text-2xl font-semibold text-ink">
          Could not open your workspace
        </h1>
        <p role="alert" className="mt-3 text-base text-ink">
          {message ?? "Something went wrong. Try again."}
        </p>
        <button
          type="button"
          className={`${primaryButtonClass} mt-6`}
          onClick={() => {
            if (onRetry) onRetry();
            else router.refresh();
          }}
        >
          Try again
        </button>
      </div>
    </main>
  );
}
