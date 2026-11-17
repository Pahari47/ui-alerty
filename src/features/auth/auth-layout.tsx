import type { ReactNode } from "react";

export function AuthLayoutShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-[28rem]">{children}</div>
    </main>
  );
}
