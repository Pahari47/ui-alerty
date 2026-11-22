"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";

const AuthSkyline = dynamic(
  () => import("@/features/auth/auth-skyline").then((mod) => mod.AuthSkyline),
  {
    ssr: false,
    loading: () => <div aria-hidden="true" className="aspect-[5/4] w-full" />,
  },
);

export function AuthStage({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center">
      <div className="mx-auto w-full max-w-[56rem] px-4 py-8 sm:px-6 lg:py-10">
        <div className="flex flex-col overflow-hidden rounded-lg border border-border shadow-md lg:flex-row">
          <main className="bg-card px-6 py-8 sm:px-8 lg:w-1/2">{children}</main>
          <aside className="hidden flex-col border-border bg-surface-muted px-6 py-8 sm:px-8 lg:flex lg:w-1/2 lg:border-l">
            <p className="text-base font-medium leading-6 text-text">
              Alerty tells you when a heartbeat stops.
            </p>
            <div className="flex flex-1 items-center py-6">
              <AuthSkyline />
            </div>
            <p className="text-sm leading-6 text-text-muted">
              A job pings a URL when it finishes. If that ping is late, you get the alert.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
