import { Suspense, type ReactNode } from "react";
import { DashboardNav } from "@/features/auth/dashboard-nav";
import { LogoutButton } from "@/features/auth/logout-button";
import type { AuthSession } from "@/features/auth/types";

export function DashboardFrame({
  session,
  children,
}: {
  session: AuthSession;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-ink/15">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink/80">Workspace</p>
              <h1 className="break-words text-xl font-semibold text-ink">
                {session.workspace.name}
              </h1>
            </div>
            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <p className="min-w-0 truncate text-base text-ink" title={session.user.name}>
                {session.user.name}
              </p>
              <LogoutButton />
            </div>
          </div>
          <Suspense fallback={<div className="min-h-11" aria-hidden="true" />}>
            <DashboardNav />
          </Suspense>
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
