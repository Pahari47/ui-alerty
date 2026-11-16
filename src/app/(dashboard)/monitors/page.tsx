import type { Metadata } from "next";
import { MonitorList } from "@/features/monitors/monitor-list";

export const metadata: Metadata = {
  title: "Monitors",
};

export default function DashboardPage() {
  return <MonitorList />;
}
