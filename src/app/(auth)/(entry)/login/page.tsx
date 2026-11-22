import type { Metadata } from "next";
import { AuthScreen } from "@/features/auth/auth-screen";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/login", {
  title: "Log in",
});

export default function LoginPage() {
  return <AuthScreen mode="login" />;
}
