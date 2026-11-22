"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { FieldError } from "@/components/ui/form-field";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthHeading } from "@/features/auth/auth-heading";
import { authPanelClass } from "@/features/auth/auth-panel";
import { authLinkClass } from "@/features/auth/classes";
import { resetPassword } from "@/features/auth/api";
import { INVALID_AUTH_LINK } from "@/features/auth/messages";
import { safeNextPath } from "@/features/auth/return-path";
import { validatePassword } from "@/features/auth/validation";
import { applyApiError } from "@/lib/form-error";

export function ResetPassword({ token }: { token: string | null }) {
  return (
    <>
      <AuthHeading
        title="Set a new password"
        titleId="reset-title"
        lede={token ? "Use 8 to 128 characters." : undefined}
        mark={false}
      />
      {token === null ? <ResetPending /> : token.length === 0 ? <InvalidResetLink /> : <ResetForm token={token} />}
      <p className="mt-6 text-sm text-text-muted">
        Already have an account?{" "}
        <Link href="/login" className={authLinkClass}>
          Log in
        </Link>
      </p>
    </>
  );
}

function ResetPending() {
  return (
    <div className={authPanelClass} aria-busy="true">
      <p role="status" className="sr-only">
        Loading reset form
      </p>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-11 w-full" />
      <Skeleton className="mt-4 h-11 w-full" />
    </div>
  );
}

function InvalidResetLink() {
  return (
    <div className={authPanelClass}>
      <p role="alert" className="text-sm leading-6 text-text">
        {INVALID_AUTH_LINK}
      </p>
    </div>
  );
}

function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const passwordId = useId();
  const formErrorId = useId();
  const pendingRef = useRef(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    return () => {
      pendingRef.current = false;
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;

    const invalid = validatePassword(password);
    setPasswordError(invalid ?? null);
    setFormError(null);
    if (invalid) {
      document.getElementById(passwordId)?.focus();
      return;
    }

    pendingRef.current = true;
    setPending(true);
    try {
      await resetPassword({ token, password });
      router.replace(safeNextPath(undefined));
    } catch (caught) {
      const described = applyApiError(caught, ["password"]);
      setPasswordError(described.fields.password ?? null);
      setFormError(described.form);
      if (described.fields.password) document.getElementById(passwordId)?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      className={`${authPanelClass} flex flex-col gap-4`}
      aria-labelledby="reset-title"
      noValidate
      onSubmit={onSubmit}
    >
      <TextField
        id={passwordId}
        label="New password"
        type="password"
        name="password"
        autoComplete="new-password"
        value={password}
        error={passwordError ?? undefined}
        hint="Use 8 to 128 characters."
        disabled={pending}
        maxLength={128}
        onChange={(value) => {
          setPassword(value);
          setPasswordError(null);
        }}
      />
      <FieldError id={formErrorId} error={formError ?? undefined} />
      <Button type="submit" className="w-full" pending={pending} pendingLabel="Saving password">
        Save password
      </Button>
    </form>
  );
}
