import type { Metadata } from "next";
import { EmptyMonitors } from "@/features/workspaces/empty-monitors";

export const metadata: Metadata = {
  title: "Workspace",
};

export default function DashboardPage() {
  return <EmptyMonitors />;
}
