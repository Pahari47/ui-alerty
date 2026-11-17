"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { googleClientId } from "@/lib/env";
import { logIn, signInWithGoogle, signUp } from "@/features/auth/api";
import { primaryButtonClass, textInputClass } from "@/features/auth/classes";
import { GoogleButton } from "@/features/auth/google-button";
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

export function CredentialsForm({
  mode,
  labelledBy,
}: {
  mode: AuthMode;
  labelledBy: string;
}) {
  const router = useRouter();
  const pendingRef = useRef(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState<"form" | "google" | null>(null);
  const googleId = googleClientId();

  // Activity can show this form again with the submit state still set.
  useLayoutEffect(() => {
    return () => {
      pendingRef.current = false;
      setPending(null);
    };
  }, []);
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

  function showFailure(error: unknown) {
    const described = describeError(error);
    setFieldErrors(described.fields);
    setFormError(described.form);
    const first = FIELD_ORDER[mode].find((field) => described.fields[field]);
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
    setFormError(null);
    const firstInvalid = FIELD_ORDER[mode].find((field) => errors[field]);
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    pendingRef.current = true;
    setPending("form");
    try {
      if (mode === "signup") {
        await signUp({
          name: name.trim(),
          email: email.trim(),
          password,
        });
      } else {
        await logIn({ email: email.trim(), password });
      }
      router.replace("/monitors");
    } catch (error) {
      showFailure(error);
      release();
    }
  }

  async function onGoogle(credential: string) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("google");
    setFormError(null);
    try {
      await signInWithGoogle(credential);
      router.replace("/monitors");
    } catch (error) {
      showFailure(error);
      release();
    }
  }

  const busy = pending !== null;
  const submitLabel =
    mode === "signup"
      ? pending === "form"
        ? "Creating account"
        : "Create account"
      : pending === "form"
        ? "Logging in"
        : "Log in";

  return (
    <form
      className="mt-8 flex flex-col gap-4 rounded-2xl border border-ink/15 p-5 sm:p-6"
      aria-labelledby={labelledBy}
      noValidate
      onSubmit={onSubmit}
    >
      {formError ? (
        <p role="alert" className="text-sm font-medium text-text">
          {formError}
        </p>
      ) : null}

      {mode === "signup" ? (
        <Field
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

      <Field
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

      <Field
        id={fieldId("password")}
        label="Password"
        type="password"
        name="password"
        autoComplete={mode === "signup" ? "new-password" : "current-password"}
        value={password}
        error={fieldErrors.password}
        hint={mode === "signup" ? "Use 8 to 128 characters." : undefined}
        disabled={busy}
        minLength={8}
        maxLength={128}
        onChange={(value) => {
          setPassword(value);
          clearFieldError("password");
        }}
      />

      <button
        type="submit"
        className={primaryButtonClass}
        disabled={busy}
        aria-busy={pending === "form"}
      >
        {submitLabel}
      </button>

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

function Field({
  id,
  label,
  type,
  name,
  autoComplete,
  value,
  error,
  hint,
  disabled,
  minLength,
  maxLength,
  onChange,
}: {
  id: string;
  label: string;
  type: "text" | "email" | "password";
  name: string;
  autoComplete: string;
  value: string;
  error?: string;
  hint?: string;
  disabled: boolean;
  minLength?: number;
  maxLength?: number;
  onChange: (value: string) => void;
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter((item) => item !== null)
    .join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium tracking-wide text-text-muted uppercase">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        autoCapitalize={type === "email" ? "none" : undefined}
        spellCheck={type === "text" ? undefined : false}
        inputMode={type === "email" ? "email" : undefined}
        required
        minLength={minLength}
        maxLength={maxLength}
        value={value}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={textInputClass}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? (
        <p id={hintId} className="text-sm text-text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-sm font-medium text-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}
