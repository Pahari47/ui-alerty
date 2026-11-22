import type { Metadata } from "next";
import { ForgotPassword } from "@/features/auth/forgot-password";
import { AuthFrame } from "@/features/auth/auth-layout";

export const metadata: Metadata = {
  title: "Reset your password",
};

export default function ForgotPage() {
  return (
    <AuthFrame nav>
      <ForgotPassword />
    </AuthFrame>
  );
}
