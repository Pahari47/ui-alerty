"use client";

import { useLayoutEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthLayoutShell } from "@/features/auth/auth-layout";
import { nextFromLocation } from "@/features/auth/return-path";

export function ReplaceWithNext() {
  const router = useRouter();

  useLayoutEffect(() => {
    router.replace(nextFromLocation());
  }, [router]);

  return (
    <AuthLayoutShell>
      <p role="status" className="sr-only">
        Opening your workspace
      </p>
    </AuthLayoutShell>
  );
}
