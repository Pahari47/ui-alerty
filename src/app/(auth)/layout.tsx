import type { ReactNode } from "react";
import { AuthLayoutShell } from "@/features/auth/auth-layout";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AuthLayoutShell>{children}</AuthLayoutShell>;
}
