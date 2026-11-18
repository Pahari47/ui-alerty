"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { Toaster as Sonner, toast, type ToasterProps } from "sonner";
import { resolvedTheme, serverTheme, subscribeTheme } from "@/features/theme/theme";

export { toast };

export function Toaster({ ...props }: ToasterProps) {
  const theme = useSyncExternalStore(subscribeTheme, resolvedTheme, serverTheme);

  return (
    <Sonner
      {...props}
      theme={theme}
      position="bottom-right"
      duration={4000}
      visibleToasts={4}
      expand
      gap={8}
      offset={16}
      mobileOffset={16}
      containerAriaLabel="Status notices"
      className="toaster group"
      style={
        {
          "--width": "min(22rem, calc(100vw - 2rem))",
          fontFamily: "inherit",
        } as CSSProperties
      }
      toastOptions={{
        unstyled: true,
        duration: 4000,
        classNames: {
          toast: "w-full",
        },
        style: {
          transition: "transform 160ms ease, opacity 160ms ease, height 160ms ease",
        },
      }}
    />
  );
}
