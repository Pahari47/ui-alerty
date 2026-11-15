import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingNote } from "@/components/ui/states";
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
        <section className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
          <LoadingNote label="Loading monitor" />
        </section>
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
