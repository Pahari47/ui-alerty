import type { Metadata } from "next";
import { TermsOfService } from "@/features/marketing/terms-of-service";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms for using Alertify: accounts, acceptable use, alerts, and liability.",
};

export default function TermsPage() {
  return <TermsOfService />;
}
