import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ApiError } from "@/lib/api";
import { getMe } from "@/features/auth/api";
import { DashboardFrame } from "@/features/auth/dashboard-frame";
import { DashboardStatus } from "@/features/auth/dashboard-status";
import { PreservedPage } from "@/features/auth/preserved-page";
import { SessionGate } from "@/features/auth/session-gate";
import type { AuthSession } from "@/features/auth/types";

async function DashboardGuard({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("alertify_session");

  // The API sets this cookie on its own host. Next only receives it when the
  // browser sent it here. Otherwise the client calls /v1/auth/me and the
  // browser attaches the cookie.
  if (!sessionCookie?.value) {
    return <SessionGate>{children}</SessionGate>;
  }

  let session: AuthSession | null = null;
  let failure: ApiError | null = null;
  try {
    session = await getMe({
      cookie: `alertify_session=${sessionCookie.value}`,
    });
  } catch (error) {
    failure =
      error instanceof ApiError
        ? error
        : new ApiError(0, "Could not load your workspace.");
  }

  if (failure?.status === 401) {
    redirect("/login");
  }

  if (failure || !session) {
    return (
      <>
        <DashboardStatus
          status="error"
          message={failure?.message ?? "Could not load your workspace."}
        />
        <PreservedPage>{children}</PreservedPage>
      </>
    );
  }

  return <DashboardFrame session={session}>{children}</DashboardFrame>;
}

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense
      fallback={
        <>
          <DashboardStatus status="loading" />
          <PreservedPage>{children}</PreservedPage>
        </>
      }
    >
      <DashboardGuard>{children}</DashboardGuard>
    </Suspense>
  );
}
