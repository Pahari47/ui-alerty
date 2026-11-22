import type { Metadata } from "next";
import { TermsOfService } from "@/features/marketing/terms-of-service";
import { withMarketingCanonical } from "@/lib/seo";

export const metadata: Metadata = withMarketingCanonical("/terms", {
  title: "Terms of service",
  description: "The terms for using Alerty: accounts, acceptable use, alerts, and liability.",
});

export default function TermsPage() {
  return <TermsOfService />;
}
