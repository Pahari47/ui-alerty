"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { Skyline } from "@/components/ui/isometric/skyline";
import { resolvedTheme, serverTheme, subscribeTheme } from "@/features/theme/theme";

export function AuthSkyline() {
  const theme = useSyncExternalStore(subscribeTheme, resolvedTheme, serverTheme);

  return (
    <Skyline
      intensity={0.6}
      theme={theme}
      className="w-full"
      style={{ "--iso-accent": "var(--brand)", "--iso-plate": "var(--surface)" } as CSSProperties}
    />
  );
}
