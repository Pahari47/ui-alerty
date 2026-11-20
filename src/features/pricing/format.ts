import type { BillingInterval, PaidPlan, PlanCode } from "@/features/billing/types";
import type { CatalogPlan } from "@/features/pricing/types";

const RANK: Record<PlanCode, number> = {
  free: 0,
  pro: 1,
  agency: 2,
};

const wholeUsd = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const centsUsd = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function orderedPlans(plans: readonly CatalogPlan[]): CatalogPlan[] {
  const sorted = [...plans].sort((left, right) => RANK[left.code] - RANK[right.code]);
  const seen = new Set<PlanCode>();
  return sorted.filter((plan) => {
    if (seen.has(plan.code)) return false;
    seen.add(plan.code);
    return true;
  });
}

export function planRank(code: PlanCode): number {
  return RANK[code];
}

export function priceCents(plan: CatalogPlan, interval: BillingInterval): number {
  if (plan.code === "free") return 0;
  return interval === "year" ? plan.yearly_amount_cents : plan.monthly_amount_cents;
}

export function formatPlanPrice(cents: number): string {
  if (cents % 100 === 0) return wholeUsd.format(cents / 100);
  return centsUsd.format(cents / 100);
}

export function periodLabel(interval: BillingInterval): string {
  return interval === "year" ? "year" : "month";
}

/** Discount beside Yearly, from the paid plans only. Null when they do not agree. */
export function yearlyDiscountLabel(plans: readonly CatalogPlan[]): string | null {
  const paid = plans.filter((plan) => plan.code !== "free");
  if (paid.length === 0) return null;
  if (paid.some((plan) => plan.monthly_amount_cents <= 0)) return null;
  if (
    paid.every((plan) => plan.yearly_amount_cents === plan.monthly_amount_cents * 10)
  ) {
    return "2 months free";
  }
  const percents = paid.map((plan) => {
    const full = plan.monthly_amount_cents * 12;
    return Math.round(((full - plan.yearly_amount_cents) * 100) / full);
  });
  const first = percents[0];
  if (first === undefined || first <= 0) return null;
  if (!percents.every((value) => value === first)) return null;
  return `${first}% off`;
}

export function paidPlanNames(
  plans: readonly CatalogPlan[],
): Record<PaidPlan, string> | null {
  const pro = plans.find((plan) => plan.code === "pro")?.name.trim() ?? "";
  const agency = plans.find((plan) => plan.code === "agency")?.name.trim() ?? "";
  if (!pro || !agency) return null;
  return { pro, agency };
}

export function monitorFact(count: number): string {
  return count === 1 ? "1 monitor" : `${count} monitors`;
}
