"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthHeading } from "@/features/auth/auth-heading";
import { authPanelClass } from "@/features/auth/auth-panel";
import { authLinkClass } from "@/features/auth/classes";
import { verifyEmail } from "@/features/auth/api";
import { INVALID_AUTH_LINK } from "@/features/auth/messages";
import { safeNextPath } from "@/features/auth/return-path";
import { ApiError } from "@/lib/api";
import { messageOf } from "@/lib/use-client-resource";

const confirmations = new Map<string, Promise<void>>();

function confirmEmail(token: string): Promise<void> {
  const existing = confirmations.get(token);
  if (existing) return existing;
  const pending = verifyEmail(token);
  pending.catch(() => {});
  confirmations.set(token, pending);
  return pending;
}

type VerifyPhase =
  | { status: "loading" }
  | { status: "done" }
  | { status: "invalid"; message: string }
  | { status: "error"; message: string };

export function VerifyEmail({ token }: { token: string | null }) {
  return (
    <>
      <AuthHeading title="Confirm your email" titleId="verify-title" />
      {token === null ? (
        <VerifyPending />
      ) : token.length === 0 ? (
        <VerifyResult phase={{ status: "invalid", message: INVALID_AUTH_LINK }} />
      ) : (
        <VerifyRequest token={token} />
      )}
    </>
  );
}

function VerifyRequest({ token }: { token: string }) {
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<VerifyPhase>({ status: "loading" });

  useEffect(() => {
    let active = true;
    confirmEmail(token).then(
      () => {
        if (active) setPhase({ status: "done" });
      },
      (error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 400) {
          setPhase({ status: "invalid", message: messageOf(error, INVALID_AUTH_LINK) });
          return;
        }
        setPhase({ status: "error", message: messageOf(error) });
      },
    );
    return () => {
      active = false;
    };
  }, [token, attempt]);

  return (
    <VerifyResult
      phase={phase}
      onRetry={
        phase.status === "error"
          ? () => {
              confirmations.delete(token);
              setPhase({ status: "loading" });
              setAttempt((current) => current + 1);
            }
          : undefined
      }
    />
  );
}

function VerifyPending() {
  return (
    <div className={authPanelClass} aria-busy="true">
      <p role="status" className="sr-only">
        Confirming your email
      </p>
      <Skeleton className="h-4 w-56" />
      <Skeleton className="mt-3 h-4 w-32" />
    </div>
  );
}

function VerifyResult({
  phase,
  onRetry,
}: {
  phase: VerifyPhase;
  onRetry?: () => void;
}) {
  if (phase.status === "loading") return <VerifyPending />;

  const monitors = safeNextPath(undefined);

  return (
    <div className={authPanelClass}>
      {phase.status === "done" ? (
        <>
          <p role="status" className="text-sm leading-6 text-text">
            Your email is confirmed.
          </p>
          <p className="mt-4 flex flex-col items-start gap-2 text-sm">
            <Link href={monitors} className={authLinkClass}>
              Go to monitors
            </Link>
            <Link href="/login" className={authLinkClass}>
              Log in
            </Link>
          </p>
        </>
      ) : null}
      {phase.status === "invalid" ? (
        <>
          <p role="alert" className="text-sm leading-6 text-text">
            {phase.message}
          </p>
          <p className="mt-4 text-sm">
            <Link href="/login" className={authLinkClass}>
              Log in
            </Link>
          </p>
        </>
      ) : null}
      {phase.status === "error" ? (
        <>
          <p role="alert" className="text-sm leading-6 text-text">
            {phase.message}
          </p>
          <div className="mt-4 flex flex-col items-start gap-3">
            {onRetry ? (
              <Button type="button" onClick={onRetry}>
                Try again
              </Button>
            ) : null}
            <Link href="/login" className={authLinkClass}>
              Log in
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
}
