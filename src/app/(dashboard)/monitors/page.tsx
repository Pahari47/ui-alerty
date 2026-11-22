import { Suspense } from "react";
import type { Metadata } from "next";
import { Page } from "@/components/ui/page";
import { LoadingSkeleton } from "@/components/ui/states";
import { MonitorList } from "@/features/monitors/monitor-list";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/monitors", {
  title: "Monitors",
});

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <Page>
          <LoadingSkeleton label="Loading monitors" />
        </Page>
      }
    >
      <MonitorList />
    </Suspense>
  );
}
