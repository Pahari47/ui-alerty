import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingSettings } from "@/features/billing/billing-settings";
import { Page, PageHeader } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/settings/billing", {
  title: "Billing",
});

function BillingFallback() {
  return (
    <Page>
      <PageHeader title="Billing" description="Plan limits and payment for this workspace." />
      <div aria-busy="true">
        <p role="status" className="sr-only">
          Loading billing
        </p>
        <Skeleton className="h-24 w-full" />
      </div>
    </Page>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<BillingFallback />}>
      <BillingSettings />
    </Suspense>
  );
}
