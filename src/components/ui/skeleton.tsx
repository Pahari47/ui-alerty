import type { ComponentProps } from "react";
import { cx } from "@/components/ui/cx";

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cx("motion-safe:animate-pulse rounded-md bg-text/10", className)}
      {...props}
    />
  );
}
