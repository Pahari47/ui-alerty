import type { Metadata } from "next";
import { AuthScreen } from "@/features/auth/auth-screen";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/signup", {
  title: "Sign up",
});

export default function SignupPage() {
  return <AuthScreen mode="signup" />;
}
