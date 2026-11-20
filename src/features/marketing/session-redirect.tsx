"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { isAbortError } from "@/lib/api";
import { getMe } from "@/features/auth/api";
import { nextFromLocation } from "@/features/auth/return-path";

export function SessionRedirect({ children }: { children: ReactNode }) {
  const router = useRouter();
  const routerRef = useRef(router);

  useLayoutEffect(() => {
    routerRef.current = router;
  }, [router]);

  useLayoutEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMe({ signal: controller.signal })
      .then(() => {
        if (!active) return;
        routerRef.current.replace(nextFromLocation());
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return children;
}
