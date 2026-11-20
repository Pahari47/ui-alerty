import { ApiError, api } from "@/lib/api";
import {
  parseBilling,
  parseCheckoutUrl,
  parsePortalUrl,
  type BillingInterval,
  type BillingState,
  type PaidPlan,
} from "@/features/billing/types";

export async function getBilling(signal?: AbortSignal): Promise<BillingState> {
  return parseBilling(await api("/v1/billing", { signal }));
}

export async function startCheckout(plan: PaidPlan, interval: BillingInterval): Promise<string | null> {
  return parseCheckoutUrl(
    await api("/v1/billing/checkout", { method: "POST", json: { plan, interval } }),
  );
}

export async function confirmCheckout(
  subscriptionId: string,
  signal?: AbortSignal,
): Promise<BillingState> {
  return parseBilling(
    await api("/v1/billing/confirm", {
      method: "POST",
      json: { subscription_id: subscriptionId },
      signal,
    }),
  );
}

export async function openPortal(): Promise<string> {
  return parsePortalUrl(await api("/v1/billing/portal", { method: "POST" }));
}

export function billingLocation(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new ApiError(0, "Billing did not return a link.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ApiError(0, "Billing did not return a link.");
  }
  return parsed.href;
}
