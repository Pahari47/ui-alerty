import { DashboardShell } from "@/features/auth/dashboard-shell";

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return <DashboardShell>{children}</DashboardShell>;
}
