import Link from "next/link";
import { CredentialsForm } from "@/features/auth/credentials-form";
import { authLinkClass } from "@/features/auth/classes";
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
  const copy = COPY[mode];
  const titleId = `${mode}-title`;
  const google = googleClientId() !== undefined;

  return (
    <>
      <p className="text-sm font-bold tracking-[0.14em] text-ink uppercase">
        Alertify
      </p>
      <h1 id={titleId} className="mt-3 text-3xl font-semibold text-ink">
        {copy.title}
      </h1>
      <p className="mt-2 text-base leading-6 text-ink">
        {google ? copy.ledeWithGoogle : copy.lede}
      </p>
      <CredentialsForm mode={mode} labelledBy={titleId} />
      <p className="mt-6 text-base text-ink">
        {copy.prompt}{" "}
        <Link href={copy.href} className={authLinkClass}>
          {copy.label}
        </Link>
      </p>
    </>
  );
}
