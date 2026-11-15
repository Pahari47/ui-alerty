"use client";

import { useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { logOut } from "@/features/auth/api";
import { secondaryButtonClass } from "@/features/auth/classes";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Activity can show this screen again with the in-flight state still set.
  useLayoutEffect(() => {
    return () => {
      setPending(false);
    };
  }, []);

  async function onLogout() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await logOut();
      router.replace("/login");
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not log out. Try again.",
      );
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <button
        type="button"
        className={secondaryButtonClass}
        onClick={() => {
          void onLogout();
        }}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? "Logging out" : "Log out"}
      </button>
      {error ? (
        <p role="alert" className="text-sm font-medium text-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
