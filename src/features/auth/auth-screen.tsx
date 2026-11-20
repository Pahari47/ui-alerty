"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/features/brand/logo";
import { CredentialsForm } from "@/features/auth/credentials-form";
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

  return (
    <>
      <Link href="/" className="inline-flex min-h-11 w-fit items-center">
        <Logo height={36} priority />
      </Link>
      <h1 id={titleId} className="mt-3 text-page font-semibold text-text">
        {copy.title}
      </h1>
      <p className="mt-2 text-base leading-6 text-text-muted">
        {google ? copy.ledeWithGoogle : copy.lede}
      </p>
      <CredentialsForm mode={mode} labelledBy={titleId} next={next} />
      <p className="mt-6 text-sm text-text-muted">
        {copy.prompt}{" "}
        <Link href={authHref(copy.href, next)} className={authLinkClass}>
          {copy.label}
        </Link>
      </p>
    </>
  );
}
