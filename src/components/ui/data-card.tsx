import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export function DataCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("min-w-0 rounded-lg border border-line bg-card", className)}>{children}</div>;
}
