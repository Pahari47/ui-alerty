import {
  isRecord,
  missing,
  requireBoolean,
  requireInteger,
  requireNullableString,
  requireString,
  requireStringList,
} from "@/lib/parse";

export const PLAN_CODES = ["free", "pro", "agency"] as const;
export const PAID_PLANS = ["pro", "agency"] as const;
export const BILLING_INTERVALS = ["month", "year"] as const;

export type PlanCode = (typeof PLAN_CODES)[number];
export type PaidPlan = (typeof PAID_PLANS)[number];
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export type BillingPlan = {
  code: PlanCode;
  name: string;
  max_monitors: number;
  min_interval_seconds: number;
  history_retention_days: number;
  allowed_channels: string[];
};

export type BillingSubscription = {
  status: string;
  interval: BillingInterval;
  cancel_at_period_end: boolean;
  current_period_ends_at: string | null;
};

export type BillingOffer = {
  plan: PaidPlan;
  interval: BillingInterval;
  amount_cents: number;
  currency: "USD";
  configured: boolean;
};

export type BillingUsage = {
  monitors: number;
};

export type BillingState = {
  plan: BillingPlan;
  subscription: BillingSubscription | null;
  offers: BillingOffer[];
  billing_configured: boolean;
  usage: BillingUsage | null;
};

function requirePlanCode(value: string, field: string): PlanCode {
  if (value === "free" || value === "pro" || value === "agency") return value;
  missing(field);
}

function requirePaidPlan(value: string): PaidPlan {
  if (value === "pro" || value === "agency") return value;
  missing("plan");
}

function requireInterval(value: string, field: string): BillingInterval {
  if (value === "month" || value === "year") return value;
  missing(field);
}

function parsePlan(value: unknown): BillingPlan {
  if (!isRecord(value)) missing("plan");
  return {
    code: requirePlanCode(requireString(value, "code"), "code"),
    name: requireString(value, "name"),
    max_monitors: requireInteger(value, "max_monitors"),
    min_interval_seconds: requireInteger(value, "min_interval_seconds"),
    history_retention_days: requireInteger(value, "history_retention_days"),
    allowed_channels: requireStringList(value, "allowed_channels"),
  };
}

function parseSubscription(value: unknown): BillingSubscription | null {
  if (value === null) return null;
  if (!isRecord(value)) missing("subscription");
  return {
    status: requireString(value, "status"),
    interval: requireInterval(requireString(value, "interval"), "interval"),
    cancel_at_period_end: requireBoolean(value, "cancel_at_period_end"),
    current_period_ends_at: requireNullableString(value, "current_period_ends_at"),
  };
}

function parseOffer(value: unknown): BillingOffer {
  if (!isRecord(value)) missing("offers");
  const currency = requireString(value, "currency");
  if (currency !== "USD") missing("currency");
  return {
    plan: requirePaidPlan(requireString(value, "plan")),
    interval: requireInterval(requireString(value, "interval"), "interval"),
    amount_cents: requireInteger(value, "amount_cents"),
    currency,
    configured: requireBoolean(value, "configured"),
  };
}

function parseUsage(value: Record<string, unknown>): BillingUsage | null {
  if (!("usage" in value) || value.usage === undefined) return null;
  const usage = value.usage;
  if (!isRecord(usage)) missing("usage");
  return { monitors: requireInteger(usage, "monitors") };
}

export function parseBilling(value: unknown): BillingState {
  if (!isRecord(value)) missing("billing");
  if (!Array.isArray(value.offers)) missing("offers");
  return {
    plan: parsePlan(value.plan),
    subscription: parseSubscription(value.subscription),
    offers: value.offers.map(parseOffer),
    billing_configured: requireBoolean(value, "billing_configured"),
    usage: parseUsage(value),
  };
}

export function parseCheckoutUrl(value: unknown): string | null {
  if (!isRecord(value) || !("url" in value)) missing("url");
  const url = value.url;
  if (url === null) return null;
  if (typeof url !== "string" || url.trim().length === 0) missing("url");
  return url;
}

export function parsePortalUrl(value: unknown): string {
  const url = parseCheckoutUrl(value);
  if (url === null) missing("url");
  return url;
}
