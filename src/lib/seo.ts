import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { docsHref, type DocsPage } from "@/features/docs/manifest";
import { orderedPlans } from "@/features/pricing/format";
import { loadPublicPlans } from "@/features/pricing/load-plans";
import type { CatalogPlan } from "@/features/pricing/types";

export const MARKETING_ORIGIN = "https://alerty.in";
export const APP_ORIGIN = "https://app.alerty.in";
export const APP_HOST = "app.alerty.in";

export const HOME_TITLE = "Cron job monitoring that alerts when a ping is late";
export const HOME_DESCRIPTION =
  "Cron and heartbeat monitoring for scheduled jobs. A job pings a URL, and a late ping sends an alert.";

export const PRICING_TITLE = "Cron monitoring plans and prices";
export const PRICING_DESCRIPTION =
  "Plans for how many jobs you can watch, how often they can check in, and where a late ping is sent.";

const PRICING_URL = `${MARKETING_ORIGIN}/pricing`;

export function withMarketingCanonical(path: string, metadata: Metadata): Metadata {
  return {
    ...metadata,
    alternates: { canonical: path },
  };
}

export function withAppCanonical(path: string, metadata: Metadata): Metadata {
  return {
    ...metadata,
    alternates: { canonical: `${APP_ORIGIN}${path}` },
  };
}

export function absoluteMarketingUrl(path: string): string {
  if (path === "/") return MARKETING_ORIGIN;
  return `${MARKETING_ORIGIN}${path}`;
}

type Offer = {
  "@type": "Offer";
  name: string;
  price: string;
  priceCurrency: CatalogPlan["currency"];
  url: string;
};

function dollarsFromCents(cents: number): string {
  const whole = Math.trunc(cents / 100);
  const fraction = Math.abs(cents % 100);
  return `${whole}.${String(fraction).padStart(2, "0")}`;
}

function paidOffer(plan: CatalogPlan, interval: "month" | "year"): Offer {
  const cents = interval === "year" ? plan.yearly_amount_cents : plan.monthly_amount_cents;
  return {
    "@type": "Offer",
    name: `${plan.name} ${interval === "year" ? "yearly" : "monthly"}`,
    price: dollarsFromCents(cents),
    priceCurrency: plan.currency,
    url: PRICING_URL,
  };
}

export function offersFromPlans(plans: readonly CatalogPlan[]): Offer[] {
  const offers: Offer[] = [];
  for (const plan of orderedPlans(plans)) {
    if (plan.code === "free") {
      offers.push({
        "@type": "Offer",
        name: plan.name,
        price: "0",
        priceCurrency: plan.currency,
        url: PRICING_URL,
      });
      continue;
    }
    offers.push(paidOffer(plan, "month"));
    offers.push(paidOffer(plan, "year"));
  }
  return offers;
}

export function productJsonLd(plans: readonly CatalogPlan[] | null) {
  const application: {
    "@type": "SoftwareApplication";
    name: string;
    url: string;
    description: string;
    offers?: Offer[];
  } = {
    "@type": "SoftwareApplication",
    name: "Alerty",
    url: MARKETING_ORIGIN,
    description: HOME_DESCRIPTION,
  };

  if (plans) {
    const offers = offersFromPlans(plans);
    if (offers.length > 0) application.offers = offers;
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Alerty",
        url: MARKETING_ORIGIN,
        logo: `${MARKETING_ORIGIN}/alerty-icon.jpg`,
      },
      application,
    ],
  };
}

export async function loadProductJsonLd() {
  try {
    return productJsonLd(await loadPublicPlans());
  } catch (error) {
    unstable_rethrow(error);
    return productJsonLd(null);
  }
}

export function docsBreadcrumbJsonLd(page: DocsPage) {
  const crumbs: { name: string; path: string }[] = [
    { name: "Home", path: "/" },
    { name: "Docs", path: "/docs" },
  ];
  if (page.slug !== "") {
    crumbs.push({ name: page.title, path: docsHref(page.slug) });
  }

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteMarketingUrl(crumb.path),
    })),
  };
}
