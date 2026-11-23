"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { notifyFormError, useToast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { googleClientId } from "@/lib/env";
import { logIn, signInWithGoogle, signUp } from "@/features/auth/api";
import { authPanelClass } from "@/features/auth/auth-panel";
import { GoogleButton } from "@/features/auth/google-button";
import { UNVERIFIED_LOGIN_DETAIL } from "@/features/auth/messages";
import { PasswordField } from "@/features/auth/password-field";
import { safeNextPath } from "@/features/auth/return-path";
import type { AuthMode } from "@/features/auth/types";
import {
  validateCredentials,
  type CredentialField,
  type FieldErrors,
} from "@/features/auth/validation";

const FIELD_ORDER: Record<AuthMode, CredentialField[]> = {
  login: ["email", "password"],
  signup: ["name", "email", "password"],
};

function describeError(error: unknown): { form: string | null; fields: FieldErrors } {
  if (!(error instanceof ApiError)) {
    return { form: "Something went wrong. Try again.", fields: {} };
  }

  const fields: FieldErrors = {};
  const leftover: string[] = [];
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    if (key === "name" || key === "email" || key === "password") {
      fields[key] = message;
    } else {
      leftover.push(message);
    }
  }

  if (Object.keys(fields).length === 0 && leftover.length === 0) {
    return { form: error.message, fields };
  }

  return { form: leftover.length > 0 ? leftover.join(" ") : null, fields };
}

function isUnverifiedLogin(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 403 &&
    error.message === UNVERIFIED_LOGIN_DETAIL
  );
}

export function CredentialsForm({
  mode,
  labelledBy,
  next,
  concealed = false,
  onCodeStep,
  onSignupAccepted,
  onSignupFailed,
}: {
  mode: AuthMode;
  labelledBy: string;
  next?: string;
  /** Signup stays mounted under the code step so a failed account request can return these fields. */
  concealed?: boolean;
  onCodeStep: (email: string) => void;
  onSignupAccepted?: (email: string) => void;
  onSignupFailed?: () => void;
}) {
  const router = useRouter();
  const notify = useToast();
  const pendingRef = useRef(false);
  const aliveRef = useRef(true);
  const focusOnReveal = useRef<CredentialField | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState<"form" | "google" | null>(null);
  const googleId = googleClientId();

  // Activity can show this form again with the submit state still set.
  useLayoutEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      pendingRef.current = false;
      setPending(null);
    };
  }, []);

  useLayoutEffect(() => {
    if (concealed) return;
    const field = focusOnReveal.current;
    if (!field) return;
    focusOnReveal.current = null;
    document.getElementById(`${labelledBy}-fields-${field}`)?.focus();
  }, [concealed, fieldErrors, labelledBy]);
  const baseId = `${labelledBy}-fields`;

  function fieldId(field: CredentialField) {
    return `${baseId}-${field}`;
  }

  function clearFieldError(field: CredentialField) {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function focusField(field: CredentialField) {
    document.getElementById(fieldId(field))?.focus();
  }

  function showFailure(error: unknown, restoreFocus = false) {
    const described = describeError(error);
    setFieldErrors(described.fields);
    notifyFormError(notify, described.form, described.fields);
    const first = FIELD_ORDER[mode].find((field) => described.fields[field]);
    if (restoreFocus) {
      focusOnReveal.current = first ?? "email";
      return;
    }
    if (first) focusField(first);
  }

  function release() {
    pendingRef.current = false;
    setPending(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;

    const errors = validateCredentials({ mode, name, email, password });
    setFieldErrors(errors);
    const firstInvalid = FIELD_ORDER[mode].find((field) => errors[field]);
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    const address = email.trim();
    if (mode === "signup") {
      pendingRef.current = true;
      onCodeStep(address);
      void signUp({
        name: name.trim(),
        email: address,
        password,
      }).then(
        (created) => {
          if (!aliveRef.current) return;
          pendingRef.current = false;
          onSignupAccepted?.(created.email);
        },
        (error: unknown) => {
          if (!aliveRef.current) return;
          onSignupFailed?.();
          showFailure(error, true);
          release();
        },
      );
      return;
    }

    pendingRef.current = true;
    setPending("form");
    try {
      await logIn({ email: address, password });
      router.replace(safeNextPath(next));
    } catch (error) {
      if (isUnverifiedLogin(error)) {
        onCodeStep(address);
        return;
      }
      showFailure(error);
      release();
    }
  }

  async function onGoogle(credential: string) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("google");
    try {
      await signInWithGoogle(credential);
      router.replace(safeNextPath(next));
    } catch (error) {
      showFailure(error);
      release();
    }
  }

  const busy = pending !== null;
  const submitLabel = mode === "signup" ? "Create account" : "Log in";
  const pendingLabel = mode === "signup" ? "Creating account" : "Logging in";

  return (
    <form
      className={`${authPanelClass} flex flex-col gap-4`}
      aria-labelledby={labelledBy}
      hidden={concealed || undefined}
      noValidate
      onSubmit={onSubmit}
    >
      {mode === "signup" ? (
        <TextField
          id={fieldId("name")}
          label="Name"
          type="text"
          name="name"
          autoComplete="name"
          value={name}
          error={fieldErrors.name}
          disabled={busy}
          onChange={(value) => {
            setName(value);
            clearFieldError("name");
          }}
        />
      ) : null}

      <TextField
        id={fieldId("email")}
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        value={email}
        error={fieldErrors.email}
        disabled={busy}
        onChange={(value) => {
          setEmail(value);
          clearFieldError("email");
        }}
      />

      <PasswordField
        id={fieldId("password")}
        label="Password"
        name="password"
        autoComplete={mode === "signup" ? "new-password" : "current-password"}
        value={password}
        error={fieldErrors.password}
        hint={mode === "signup" ? "Use 8 to 128 characters." : undefined}
        disabled={busy}
        maxLength={128}
        onChange={(value) => {
          setPassword(value);
          clearFieldError("password");
        }}
      />

      <Button
        type="submit"
        className="w-full"
        disabled={busy && pending !== "form"}
        pending={pending === "form"}
        pendingLabel={pendingLabel}
      >
        {submitLabel}
      </Button>

      {googleId ? (
        <div className={busy ? "pointer-events-none opacity-60" : undefined}>
          <div className="flex items-center gap-3 py-1">
            <span className="h-px flex-1 bg-border" />
            <span className="text-sm text-text-subtle">or</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <GoogleButton
            clientId={googleId}
            text={mode === "signup" ? "signup_with" : "signin_with"}
            onCredential={(credential) => {
              void onGoogle(credential);
            }}
          />
          {pending === "google" ? (
            <p role="status" className="mt-2 text-center text-sm text-text-muted">
              Signing in with Google
            </p>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}

