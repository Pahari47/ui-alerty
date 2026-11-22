"use client";

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { notifyRateLimit } from "@/components/ui/toast";
import { ApiError, isAbortError } from "@/lib/api";
import { getMe } from "@/features/auth/api";
import { dashboardFont } from "@/features/auth/dashboard-font";
import {
  DashboardHeader,
  DashboardPageRow,
  DashboardSidebarRoot,
} from "@/features/auth/dashboard-sidebar";
import { DashboardProviders } from "@/features/auth/dashboard-providers";
import { DashboardStatus } from "@/features/auth/dashboard-status";
import { loginHrefFromLocation } from "@/features/auth/return-path";
import type { AuthSession } from "@/features/auth/types";

type GateState =
  | { status: "loading" }
  | { status: "ready"; session: AuthSession }
  | { status: "error"; message: string };

export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const routerRef = useRef(router);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<GateState>({ status: "loading" });

  useLayoutEffect(() => {
    routerRef.current = router;
  }, [router]);

  useLayoutEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMe({ signal: controller.signal })
      .then((session) => {
        if (!active) return;
        setState({ status: "ready", session });
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          routerRef.current.replace(loginHrefFromLocation());
          return;
        }
        if (error instanceof ApiError && error.status === 429) {
          notifyRateLimit(error.message);
          return;
        }
        setState({
          status: "error",
          message:
            error instanceof ApiError
              ? error.message
              : "Could not load your workspace.",
        });
      });

    return () => {
      active = false;
      controller.abort();
      setState({ status: "loading" });
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  const ready = state.status === "ready";
  const session = ready ? state.session : null;

  return (
    <DashboardProviders session={session} fontClassName={dashboardFont.className}>
      <DashboardSidebarRoot>
        <div className="flex min-h-dvh flex-col">
          {ready && session ? (
            <DashboardHeader
              workspaceName={session.workspace.name}
              planName={session.workspace.plan_name}
              userName={session.user.name}
              email={session.user.email}
              pictureUrl={session.user.picture_url}
            />
          ) : (
            <DashboardStatus
              status={state.status === "error" ? "error" : "loading"}
              message={state.status === "error" ? state.message : undefined}
              onRetry={state.status === "error" ? retry : undefined}
            />
          )}
          <DashboardPageRow key="page-row" showMenu={ready} grow={ready}>
            <main
              hidden={ready ? undefined : true}
              aria-hidden={ready ? undefined : true}
              className="min-w-0 flex-1 bg-bg"
            >
              {children}
            </main>
          </DashboardPageRow>
        </div>
      </DashboardSidebarRoot>
    </DashboardProviders>
  );
}
