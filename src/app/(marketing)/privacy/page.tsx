import type { Metadata } from "next";
import { PrivacyPolicy } from "@/features/marketing/privacy-policy";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How Alertify handles your account, Google sign-in, and the workspace data you create.",
};

export default function PrivacyPage() {
  return <PrivacyPolicy />;
}
