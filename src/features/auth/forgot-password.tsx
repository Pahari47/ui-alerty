"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { FieldError } from "@/components/ui/form-field";
import { AuthHeading } from "@/features/auth/auth-heading";
import { authPanelClass } from "@/features/auth/auth-panel";
import { authLinkClass } from "@/features/auth/classes";
import { requestPasswordReset } from "@/features/auth/api";
import { validateEmail } from "@/features/auth/validation";
import { applyApiError } from "@/lib/form-error";

const SENT = "If an account uses that email, we sent a reset link.";

export function ForgotPassword() {
  return (
    <>
      <AuthHeading
        title="Reset your password"
        titleId="forgot-title"
        lede="We will send a reset link to this email."
        mark={false}
      />
      <ForgotForm labelledBy="forgot-title" />
      <p className="mt-6 text-sm text-text-muted">
        Already have an account?{" "}
        <Link href="/login" className={authLinkClass}>
          Log in
        </Link>
      </p>
    </>
  );
}

function ForgotForm({ labelledBy }: { labelledBy: string }) {
  const emailId = useId();
  const formErrorId = useId();
  const pendingRef = useRef(false);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  useLayoutEffect(() => {
    return () => {
      pendingRef.current = false;
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;

    const invalid = validateEmail(email);
    setEmailError(invalid ?? null);
    setFormError(null);
    if (invalid) {
      document.getElementById(emailId)?.focus();
      return;
    }

    pendingRef.current = true;
    setPending(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (caught) {
      const described = applyApiError(caught, ["email"]);
      setEmailError(described.fields.email ?? null);
      setFormError(described.form);
      if (described.fields.email) document.getElementById(emailId)?.focus();
      pendingRef.current = false;
      setPending(false);
    }
  }

  if (sent) {
    return (
      <div className={authPanelClass}>
        <p role="status" className="text-sm leading-6 text-text">
          {SENT}
        </p>
      </div>
    );
  }

  return (
    <form
      className={`${authPanelClass} flex flex-col gap-4`}
      aria-labelledby={labelledBy}
      noValidate
      onSubmit={onSubmit}
    >
      <TextField
        id={emailId}
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        value={email}
        error={emailError ?? undefined}
        disabled={pending}
        onChange={(value) => {
          setEmail(value);
          setEmailError(null);
        }}
      />
      <FieldError id={formErrorId} error={formError ?? undefined} />
      <Button type="submit" className="w-full" pending={pending} pendingLabel="Sending reset link">
        Send reset link
      </Button>
    </form>
  );
}
