import type { Metadata } from "next";
import { Suspense } from "react";
import { pageClass } from "@/components/ui/page";
import { LoadingSkeleton } from "@/components/ui/states";
import { MonitorDetail } from "@/features/monitors/monitor-detail";

export const metadata: Metadata = {
  title: "Monitor",
};

export default function MonitorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className={pageClass}>
          <LoadingSkeleton label="Loading monitor" />
        </div>
      }
    >
      <MonitorParams params={params} />
    </Suspense>
  );
}

async function MonitorParams({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MonitorDetail key={id} id={id} />;
}
