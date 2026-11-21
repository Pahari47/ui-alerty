"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { notifyRateLimit } from "@/components/ui/toast";
import { ApiError, isAbortError } from "@/lib/api";
import { getMe } from "@/features/auth/api";
import { loginHrefFromLocation } from "@/features/auth/return-path";
import { DashboardFrame } from "@/features/auth/dashboard-frame";
import { DashboardStatus } from "@/features/auth/dashboard-status";
import { PreservedPage } from "@/features/auth/preserved-page";
import type { AuthSession } from "@/features/auth/types";

type GateState =
  | { status: "loading" }
  | { status: "ready"; session: AuthSession }
  | { status: "error"; message: string };

export function SessionGate({ children }: { children: ReactNode }) {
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

  if (state.status === "ready") {
    return <DashboardFrame session={state.session}>{children}</DashboardFrame>;
  }

  return (
    <>
      {state.status === "error" ? (
        <DashboardStatus
          status="error"
          message={state.message}
          onRetry={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}
        />
      ) : (
        <DashboardStatus status="loading" />
      )}
      <PreservedPage>{children}</PreservedPage>
    </>
  );
}

export function RedirectToLogin() {
  const router = useRouter();

  useLayoutEffect(() => {
    router.replace(loginHrefFromLocation());
  }, [router]);

  return <DashboardStatus status="loading" />;
}
