import type { ReactNode } from "react";
import { AuthEntryNav } from "@/features/auth/auth-entry-nav";
import { AuthStage } from "@/features/auth/auth-stage";

export function AuthLayoutShell({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-bg">{children}</div>;
}

export function AuthFrame({ children, nav = false }: { children: ReactNode; nav?: boolean }) {
  if (!nav) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-10">
        <div className="w-full max-w-[28rem] rounded-lg border border-border bg-card px-6 py-8 shadow-md sm:px-8">
          {children}
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AuthEntryNav />
      <AuthStage>{children}</AuthStage>
    </div>
  );
}
