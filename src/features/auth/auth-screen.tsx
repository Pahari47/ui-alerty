"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AuthHeading } from "@/features/auth/auth-heading";
import { CredentialsForm } from "@/features/auth/credentials-form";
import { EmailCodeForm } from "@/features/auth/email-code-form";
import { authLinkClass } from "@/features/auth/classes";
import { authHref } from "@/features/auth/return-path";
import type { AuthMode } from "@/features/auth/types";
import { googleClientId } from "@/lib/env";

const COPY: Record<
  AuthMode,
  {
    title: string;
    lede: string;
    ledeWithGoogle: string;
    prompt: string;
    href: "/login" | "/signup";
    label: string;
  }
> = {
  login: {
    title: "Log in",
    lede: "Use your email to open your workspace.",
    ledeWithGoogle: "Use your email, or continue with Google.",
    prompt: "Need an account?",
    href: "/signup",
    label: "Sign up",
  },
  signup: {
    title: "Create your account",
    lede: "Sign up with email to open a workspace.",
    ledeWithGoogle: "Sign up with email, or continue with Google.",
    prompt: "Already have an account?",
    href: "/login",
    label: "Log in",
  },
};

export function AuthScreen({ mode }: { mode: AuthMode }) {
  return (
    <Suspense fallback={<AuthScreenView mode={mode} />}>
      <AuthScreenFromQuery mode={mode} />
    </Suspense>
  );
}

function AuthScreenFromQuery({ mode }: { mode: AuthMode }) {
  const next = useSearchParams().get("next") ?? undefined;
  return <AuthScreenView mode={mode} next={next} />;
}

function AuthScreenView({ mode, next }: { mode: AuthMode; next?: string }) {
  const copy = COPY[mode];
  const titleId = `${mode}-title`;
  const google = googleClientId() !== undefined;
  const [codeEmail, setCodeEmail] = useState<string | null>(null);
  const [signupReady, setSignupReady] = useState(false);

  function openCodeStep(email: string) {
    if (mode === "signup") setSignupReady(false);
    setCodeEmail(email);
  }

  return (
    <>
      <AuthHeading
        title={copy.title}
        titleId={titleId}
        lede={
          codeEmail ? (
            <>
              A 6-digit code was sent to <span className="break-all font-medium text-text">{codeEmail}</span>.
              It expires in 15 minutes.
            </>
          ) : google ? (
            copy.ledeWithGoogle
          ) : (
            copy.lede
          )
        }
        mark={false}
      />
      {mode === "signup" ? (
        <CredentialsForm
          mode={mode}
          labelledBy={titleId}
          next={next}
          concealed={codeEmail !== null}
          onCodeStep={openCodeStep}
          onSignupAccepted={(email) => {
            setCodeEmail(email);
            setSignupReady(true);
          }}
          onSignupFailed={() => {
            setSignupReady(false);
            setCodeEmail(null);
          }}
        />
      ) : codeEmail ? null : (
        <CredentialsForm mode={mode} labelledBy={titleId} next={next} onCodeStep={openCodeStep} />
      )}
      {codeEmail ? (
        <EmailCodeForm
          email={codeEmail}
          labelledBy={titleId}
          next={next}
          actionsReady={mode === "signup" ? signupReady : true}
        />
      ) : null}
      <div className="mt-6 flex flex-col items-start gap-2 text-sm text-text-muted">
        {mode === "login" ? (
          <Link href="/forgot" className={authLinkClass}>
            Forgot password?
          </Link>
        ) : null}
        <p>
          {copy.prompt}{" "}
          <Link href={authHref(copy.href, next)} className={authLinkClass}>
            {copy.label}
          </Link>
        </p>
      </div>
    </>
  );
}
