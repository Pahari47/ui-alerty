import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteNav } from "@/features/marketing/site-nav";
import { PricingCatalog } from "@/features/pricing/pricing-catalog";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Monitor limits, history, and price for each Alerty plan.",
};

function PricingFallback() {
  return (
    <div className="min-h-screen bg-bg text-text">
      <SiteNav />
      <p role="status" className="sr-only">
        Loading pricing
      </p>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={<PricingFallback />}>
      <PricingCatalog />
    </Suspense>
  );
}
