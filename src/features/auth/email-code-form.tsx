"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { FieldError } from "@/components/ui/form-field";
import { confirmEmailCode, resendEmailCode } from "@/features/auth/api";
import { authPanelClass } from "@/features/auth/auth-panel";
import { safeNextPath } from "@/features/auth/return-path";
import { ApiError } from "@/lib/api";
import { applyApiError } from "@/lib/form-error";

function codeError(error: unknown): { code: string | null; form: string | null } {
  const described = applyApiError(error, ["code"]);
  if (described.fields.code) {
    return { code: described.fields.code, form: described.form };
  }
  if (error instanceof ApiError && (error.status === 400 || error.status === 422)) {
    return { code: error.message, form: null };
  }
  return { code: null, form: described.form };
}

export function EmailCodeForm({
  email,
  labelledBy,
  next,
  actionsReady = true,
}: {
  email: string;
  labelledBy: string;
  next?: string;
  /** Signup confirm and resend wait until the account request has succeeded. */
  actionsReady?: boolean;
}) {
  const router = useRouter();
  const codeId = useId();
  const formErrorId = useId();
  const pendingRef = useRef(false);
  const [code, setCode] = useState("");
  const [codeFieldError, setCodeFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeKey, setNoticeKey] = useState(0);
  const [pending, setPending] = useState<"confirm" | "resend" | null>(null);

  useLayoutEffect(() => {
    return () => {
      pendingRef.current = false;
    };
  }, []);

  useEffect(() => {
    document.getElementById(codeId)?.focus();
  }, [codeId]);

  function release() {
    pendingRef.current = false;
    setPending(null);
  }

  function showCodeFailure(error: unknown) {
    const described = codeError(error);
    setCodeFieldError(described.code);
    setFormError(described.form);
    if (described.code) document.getElementById(codeId)?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current || !actionsReady) return;

    const trimmed = code.trim();
    if (trimmed.length === 0) {
      setCodeFieldError("Enter the code.");
      setFormError(null);
      document.getElementById(codeId)?.focus();
      return;
    }

    pendingRef.current = true;
    setPending("confirm");
    setNotice(null);
    setFormError(null);
    setCodeFieldError(null);
    try {
      await confirmEmailCode({ email, code: trimmed });
      router.replace(safeNextPath(next));
    } catch (error) {
      showCodeFailure(error);
      release();
    }
  }

  async function onResend() {
    if (pendingRef.current || !actionsReady) return;
    pendingRef.current = true;
    setPending("resend");
    setNotice(null);
    setFormError(null);
    setCodeFieldError(null);
    try {
      await resendEmailCode(email);
      setNoticeKey((current) => current + 1);
      setNotice(`Sent a new code to ${email}.`);
      release();
    } catch (error) {
      const described = applyApiError(error, []);
      setFormError(described.form);
      release();
    }
  }

  const busy = pending !== null;

  return (
    <form
      className={`${authPanelClass} flex flex-col gap-4`}
      aria-labelledby={labelledBy}
      noValidate
      onSubmit={onSubmit}
    >
      <TextField
        id={codeId}
        label="Code"
        type="text"
        name="code"
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        inputMode="numeric"
        value={code}
        error={codeFieldError ?? undefined}
        disabled={busy}
        onChange={(value) => {
          setCode(value);
          setCodeFieldError(null);
        }}
      />
      {notice ? (
        <p key={noticeKey} role="status" className="text-sm leading-6 text-text-muted">
          {notice}
        </p>
      ) : null}
      <FieldError id={formErrorId} error={formError ?? undefined} />
      <Button
        type="submit"
        className="w-full"
        disabled={busy && pending !== "confirm"}
        pending={pending === "confirm"}
        pendingLabel="Confirming"
      >
        Confirm
      </Button>
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        disabled={busy && pending !== "resend"}
        pending={pending === "resend"}
        pendingLabel="Sending code"
        onClick={() => {
          void onResend();
        }}
      >
        Resend code
      </Button>
    </form>
  );
}
