"use client";

import { useLayoutEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { logOut } from "@/features/auth/api";

export function LogoutButton() {
  const notify = useToast();
  const [pending, setPending] = useState(false);

  // Activity can show this screen again with the in-flight state still set.
  useLayoutEffect(() => {
    return () => {
      setPending(false);
    };
  }, []);

  async function onLogout() {
    if (pending) return;
    setPending(true);
    try {
      await logOut();
      // A client transition stays on the dashboard with "Logging out" still set.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full load is what leaves the dashboard
      window.location.assign("/");
    } catch (caught) {
      notify?.error(
        caught instanceof ApiError && caught.message.trim().length > 0
          ? caught.message
          : "Could not log out. Try again.",
      );
      setPending(false);
    }
  }

  return (
    <div className="flex w-full flex-col items-stretch gap-1">
      <button
        type="button"
        role="menuitem"
        className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md px-3 text-left text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-muted active:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-60"
        onClick={() => {
          void onLogout();
        }}
        disabled={pending}
        aria-busy={pending}
      >
        <LogOut aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
        {pending ? "Logging out" : "Log out"}
      </button>
    </div>
  );
}
