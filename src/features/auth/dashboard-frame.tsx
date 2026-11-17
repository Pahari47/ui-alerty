import type { ReactNode } from "react";
import { DashboardProviders } from "@/features/auth/dashboard-providers";
import { dashboardFont } from "@/features/auth/dashboard-font";
import { DashboardSidebar } from "@/features/auth/dashboard-sidebar";
import type { AuthSession } from "@/features/auth/types";

export function DashboardFrame({
  session,
  children,
}: {
  session: AuthSession;
  children: ReactNode;
}) {
  return (
    <DashboardProviders session={session} fontClassName={dashboardFont.className}>
      <DashboardSidebar
        workspaceName={session.workspace.name}
        planName={session.workspace.plan_name}
        userName={session.user.name}
        email={session.user.email}
        pictureUrl={session.user.picture_url}
      >
        <main className="min-w-0 flex-1 bg-bg">{children}</main>
      </DashboardSidebar>
    </DashboardProviders>
  );
}
