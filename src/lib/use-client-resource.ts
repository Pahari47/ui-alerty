"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type SetStateAction } from "react";
import { useRouter } from "next/navigation";
import { notifyRateLimit } from "@/components/ui/toast";
import { loginHrefFromLocation } from "@/features/auth/return-path";
import { ApiError, isAbortError } from "@/lib/api";

export type ResourceState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };

const cache = new Map<string, unknown>();
const epochs = new Map<string, number>();
let session = 0;

export function clearClientResourceCache(): void {
  cache.clear();
  epochs.clear();
  session += 1;
}

export function redirectToLogin(navigate: { replace: (href: string) => void }): void {
  clearClientResourceCache();
  navigate.replace(loginHrefFromLocation());
}

function cachedState<T>(key: string): ResourceState<T> {
  if (!cache.has(key)) return { status: "loading" };
  return { status: "ready", data: cache.get(key) as T };
}

export function messageOf(
  error: unknown,
  fallback = "Something went wrong. Try again.",
): string {
  if (error instanceof ApiError && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

export function useClientResource<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const router = useRouter();
  const routerRef = useRef(router);
  const loadRef = useRef(load);
  const flightRef = useRef(0);
  const keyRef = useRef(key);
  const [attempt, setAttempt] = useState(0);
  const [flight, setFlight] = useState(0);
  const [resourceKey, setResourceKey] = useState(key);
  const [state, setState] = useState<ResourceState<T>>(() => cachedState<T>(key));
  const stateRef = useRef(state);

  if (resourceKey !== key) {
    setResourceKey(key);
    setFlight((value) => value + 1);
    setState(cachedState<T>(key));
  }

  useLayoutEffect(() => {
    routerRef.current = router;
    flightRef.current = flight;
    if (keyRef.current !== key) {
      keyRef.current = key;
      stateRef.current = state;
    }
  }, [router, key, flight, state]);

  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    const flightAtStart = flight;
    const epoch = epochs.get(key) ?? 0;
    const seenSession = session;
    let active = true;

    void loadRef
      .current(controller.signal)
      .then((data) => {
        if (session !== seenSession) return;
        if ((epochs.get(key) ?? 0) !== epoch) return;
        cache.set(key, data);
        if (!active || flightAtStart !== flightRef.current) return;
        const next = { status: "ready" as const, data };
        stateRef.current = next;
        setState(next);
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          redirectToLogin(routerRef.current);
          return;
        }
        if (session !== seenSession || !active || flightAtStart !== flightRef.current) return;
        if (error instanceof ApiError && error.status === 429) {
          notifyRateLimit(messageOf(error));
          return;
        }
        if ((epochs.get(key) ?? 0) !== epoch) return;
        if (cache.has(key)) return;
        const next = { status: "error" as const, message: messageOf(error) };
        stateRef.current = next;
        setState(next);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, key, flight]);

  const retry = useCallback(() => {
    if (key !== keyRef.current) return;
    const current = stateRef.current;
    if (current.status !== "ready") {
      if (cache.has(key)) {
        const next = { status: "ready" as const, data: cache.get(key) as T };
        stateRef.current = next;
        setState(next);
      } else {
        const next = { status: "loading" as const };
        stateRef.current = next;
        setState(next);
      }
    }
    setAttempt((value) => value + 1);
  }, [key]);

  const replace = useCallback((action: SetStateAction<ResourceState<T>>) => {
    if (key !== keyRef.current) return;
    const current = stateRef.current;
    const next = typeof action === "function" ? action(current) : action;
    if (Object.is(next, current)) return;
    epochs.set(key, (epochs.get(key) ?? 0) + 1);
    if (next.status === "ready") cache.set(key, next.data);
    stateRef.current = next;
    setState(next);
  }, [key]);

  return { state, replace, retry };
}
