import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ApiError } from "@/lib/api";
import { getMe } from "@/features/auth/api";
import { AuthLayoutShell } from "@/features/auth/auth-layout";
import { SessionRedirect } from "@/features/marketing/session-redirect";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AuthLayoutShell>{children}</AuthLayoutShell>}>
      <SignedInRedirect>{children}</SignedInRedirect>
    </Suspense>
  );
}

async function SignedInRedirect({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("alertify_session");

  if (sessionCookie?.value) {
    let signedIn = false;
    try {
      await getMe({
        cookie: `alertify_session=${sessionCookie.value}`,
      });
      signedIn = true;
    } catch (error) {
      // A 401 is logged out. Any other failure also stays here. Auth pages never go to /login.
      if (error instanceof ApiError && error.status === 401) {
        signedIn = false;
      }
    }
    if (signedIn) {
      redirect("/monitors");
    }
  }

  return (
    <SessionRedirect>
      <AuthLayoutShell>{children}</AuthLayoutShell>
    </SessionRedirect>
  );
}
