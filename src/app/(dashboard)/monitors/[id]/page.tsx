import type { Metadata } from "next";
import { Suspense } from "react";
import { pageClass } from "@/components/ui/page";
import { LoadingSkeleton } from "@/components/ui/states";
import { MonitorDetail } from "@/features/monitors/monitor-detail";
import { withAppCanonical } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return withAppCanonical(`/monitors/${encodeURIComponent(id)}`, {
    title: "Monitor",
  });
}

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
