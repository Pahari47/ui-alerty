import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { ApiError } from "@/lib/api";
import { loadPublicPlans } from "@/features/pricing/load-plans";
import { PricingCatalog, type PricingInitial } from "@/features/pricing/pricing-catalog";
import type { CatalogPlan } from "@/features/pricing/types";
import { JsonLd } from "@/lib/json-ld";
import { PRICING_DESCRIPTION, PRICING_TITLE, productJsonLd, withMarketingCanonical } from "@/lib/seo";

export const metadata: Metadata = withMarketingCanonical("/pricing", {
  title: PRICING_TITLE,
  description: PRICING_DESCRIPTION,
});

function planLoadMessage(error: unknown): string {
  if (error instanceof ApiError && error.message.trim().length > 0) return error.message;
  return "Something went wrong. Try again.";
}

export default async function PricingPage() {
  let initial: PricingInitial;
  let plans: CatalogPlan[] | null = null;
  try {
    plans = await loadPublicPlans();
    initial = { status: "ready", plans };
  } catch (error) {
    unstable_rethrow(error);
    initial = { status: "error", message: planLoadMessage(error) };
  }

  return (
    <>
      <JsonLd data={productJsonLd(plans)} />
      <PricingCatalog initial={initial} />
    </>
  );
}
