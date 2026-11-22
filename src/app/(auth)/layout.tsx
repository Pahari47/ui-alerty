import type { ReactNode } from "react";
import { AuthLayoutShell } from "@/features/auth/auth-layout";
import { GOOGLE_IDENTITY_ORIGIN, GOOGLE_IDENTITY_SCRIPT } from "@/features/auth/google-script";
import { googleClientId } from "@/lib/env";

export default function AuthLayout({ children }: { children: ReactNode }) {
  const google = googleClientId() !== undefined;

  return (
    <>
      {google ? (
        <>
          <link rel="preconnect" href={GOOGLE_IDENTITY_ORIGIN} />
          <link rel="preload" href={GOOGLE_IDENTITY_SCRIPT} as="script" />
        </>
      ) : null}
      <AuthLayoutShell>{children}</AuthLayoutShell>
    </>
  );
}
