import type { Metadata } from "next";
import { PrivacyPolicy } from "@/features/marketing/privacy-policy";
import { withMarketingCanonical } from "@/lib/seo";

export const metadata: Metadata = withMarketingCanonical("/privacy", {
  title: "Privacy policy",
  description:
    "How Alerty handles your account, Google sign-in, and the workspace data you create.",
});

export default function PrivacyPage() {
  return <PrivacyPolicy />;
}
