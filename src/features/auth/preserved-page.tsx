import type { ReactNode } from "react";

export function PreservedPage({ children }: { children: ReactNode }) {
  return (
    <div hidden aria-hidden="true">
      {children}
    </div>
  );
}
