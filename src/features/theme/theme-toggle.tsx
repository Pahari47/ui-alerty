"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { applyTheme, resolvedTheme, serverTheme, subscribeTheme } from "@/features/theme/theme";

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, resolvedTheme, serverTheme);

  return (
    <button
      type="button"
      className="theme-toggle relative inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-text transition-colors duration-150 hover:bg-surface-muted active:bg-surface-muted"
      data-resolved={theme}
      onClick={() => applyTheme(resolvedTheme() === "dark" ? "light" : "dark")}
    >
      <Moon aria-hidden="true" className="size-5 dark:hidden" strokeWidth={1.75} />
      <Sun aria-hidden="true" className="hidden size-5 dark:block" strokeWidth={1.75} />
      <span className="sr-only dark:hidden">Switch to dark theme</span>
      <span className="sr-only hidden dark:inline">Switch to light theme</span>
    </button>
  );
}
