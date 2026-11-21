"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { notifyRateLimit } from "@/components/ui/toast";
import { loginHrefFromLocation } from "@/features/auth/return-path";
import { ApiError, isAbortError } from "@/lib/api";

export type ResourceState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };

export function messageOf(
  error: unknown,
  fallback = "Something went wrong. Try again.",
): string {
  if (error instanceof ApiError && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

export function useClientResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const router = useRouter();
  const routerRef = useRef(router);
  const loadRef = useRef(load);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ResourceState<T>>({ status: "loading" });

  useLayoutEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    // Activity re-runs this effect when the page is shown again.
    void loadRef
      .current(controller.signal)
      .then((data) => {
        if (!active) return;
        setState({ status: "ready", data });
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          routerRef.current.replace(loginHrefFromLocation());
          return;
        }
        if (error instanceof ApiError && error.status === 429) {
          notifyRateLimit(messageOf(error));
          return;
        }
        setState({ status: "error", message: messageOf(error) });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  return { state, replace: setState, retry };
}
