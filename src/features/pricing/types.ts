import {
  isRecord,
  missing,
  requireInteger,
  requireString,
  requireStringList,
} from "@/lib/parse";
import type { PlanCode } from "@/features/billing/types";

export type CatalogPlan = {
  code: PlanCode;
  name: string;
  max_monitors: number;
  min_interval_seconds: number;
  history_retention_days: number;
  allowed_channels: string[];
  monthly_amount_cents: number;
  yearly_amount_cents: number;
  currency: "USD";
};

function requirePlanCode(value: string): PlanCode {
  if (value === "free" || value === "pro" || value === "agency") return value;
  missing("code");
}

function parseCatalogPlan(value: unknown): CatalogPlan {
  if (!isRecord(value)) missing("plans");
  const currency = requireString(value, "currency");
  if (currency !== "USD") missing("currency");
  return {
    code: requirePlanCode(requireString(value, "code")),
    name: requireString(value, "name"),
    max_monitors: requireInteger(value, "max_monitors"),
    min_interval_seconds: requireInteger(value, "min_interval_seconds"),
    history_retention_days: requireInteger(value, "history_retention_days"),
    allowed_channels: requireStringList(value, "allowed_channels"),
    monthly_amount_cents: requireInteger(value, "monthly_amount_cents"),
    yearly_amount_cents: requireInteger(value, "yearly_amount_cents"),
    currency,
  };
}

export function parsePlans(value: unknown): CatalogPlan[] {
  if (!isRecord(value) || !Array.isArray(value.plans)) missing("plans");
  return value.plans.map(parseCatalogPlan);
}
