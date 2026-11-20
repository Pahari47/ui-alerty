import type { BillingInterval, BillingOffer, BillingState, PaidPlan } from "@/features/billing/types";

const CHANNEL_NAMES: Record<string, string> = {
  email: "Email",
  slack: "Slack",
  discord: "Discord",
  msteams: "Microsoft Teams",
  telegram: "Telegram",
  ntfy: "ntfy",
  pagerduty: "PagerDuty",
  apprise: "Apprise",
  webhook: "Webhook",
};

const CHANNEL_ORDER = [
  "email",
  "slack",
  "discord",
  "msteams",
  "telegram",
  "ntfy",
  "pagerduty",
  "apprise",
  "webhook",
];

export function channelName(code: string): string {
  const known = CHANNEL_NAMES[code];
  if (known) return known;
  const words = code.trim().replaceAll("_", " ");
  if (words.length === 0) return code;
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function includedChannels(codes: readonly string[]): string[] {
  const unique: string[] = [];
  for (const code of codes) {
    if (!unique.includes(code)) unique.push(code);
  }
  const known = CHANNEL_ORDER.filter((code) => unique.includes(code));
  const rest = unique.filter((code) => !CHANNEL_ORDER.includes(code));
  return [...known, ...rest].map(channelName);
}

export function joinNames(names: readonly string[]): string {
  if (names.length === 0) return "No alert channels";
  if (names.length === 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export function historyLabel(days: number): string {
  return days === 1 ? "1 day" : `${days} days`;
}

export function checkLabel(seconds: number): string {
  return seconds === 1 ? "1 second" : `${seconds} seconds`;
}

export function intervalLabel(interval: BillingInterval): string {
  if (interval === "year") return "yearly";
  return "monthly";
}

const usd = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
});

export function formatUsd(amountCents: number): string {
  return usd.format(amountCents / 100);
}

export function offerFor(
  offers: readonly BillingOffer[],
  plan: PaidPlan,
  interval: BillingInterval,
): BillingOffer | undefined {
  return offers.find((offer) => offer.plan === plan && offer.interval === interval);
}

export function billingUnconfigured(billing: BillingState, interval: BillingInterval): boolean {
  if (!billing.billing_configured) return true;
  return (["pro", "agency"] as const).some((plan) => {
    const offer = offerFor(billing.offers, plan, interval);
    return offer !== undefined && !offer.configured;
  });
}

export function offerUnavailable(billing: BillingState, offer: BillingOffer | undefined): boolean {
  if (!billing.billing_configured) return true;
  if (!offer || !offer.configured) return true;
  return false;
}

export function isCurrentProduct(
  billing: BillingState,
  plan: PaidPlan,
  interval: BillingInterval,
): boolean {
  return (
    billing.plan.code === plan &&
    billing.subscription !== null &&
    billing.subscription.interval === interval
  );
}

export function canManageBilling(billing: BillingState): boolean {
  const status = billing.subscription?.status;
  return status === "active" || status === "past_due";
}
