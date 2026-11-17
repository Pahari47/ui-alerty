"use client";

import { createContext, useContext, type ReactNode } from "react";
import { ToastProvider } from "@/components/ui/toast";
import { cx } from "@/components/ui/cx";
import type { AuthSession } from "@/features/auth/types";

const SessionContext = createContext<AuthSession | null>(null);

export function useSession(): AuthSession | null {
  return useContext(SessionContext);
}

export function DashboardProviders({
  session,
  fontClassName,
  children,
}: {
  session: AuthSession;
  fontClassName: string;
  children: ReactNode;
}) {
  return (
    <SessionContext.Provider value={session}>
      <div className={cx(fontClassName, "min-h-dvh bg-bg text-text antialiased")}>
        <ToastProvider>{children}</ToastProvider>
      </div>
    </SessionContext.Provider>
  );
}
