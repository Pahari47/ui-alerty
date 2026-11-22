import type { Metadata } from "next";
import { ApiError } from "@/lib/api";
import { loadPublicPlans } from "@/features/pricing/load-plans";
import { PricingCatalog, type PricingInitial } from "@/features/pricing/pricing-catalog";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "How many jobs you can watch, how often they can check in, and where a late ping is sent.",
};

function planLoadMessage(error: unknown): string {
  if (error instanceof ApiError && error.message.trim().length > 0) return error.message;
  return "Something went wrong. Try again.";
}

export default async function PricingPage() {
  let initial: PricingInitial;
  try {
    initial = { status: "ready", plans: await loadPublicPlans() };
  } catch (error) {
    initial = { status: "error", message: planLoadMessage(error) };
  }

  return <PricingCatalog initial={initial} />;
}
