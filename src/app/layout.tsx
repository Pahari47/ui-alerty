import type { Metadata } from "next";
import { dashboardFont } from "@/features/auth/dashboard-font";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Alertify",
    template: "%s · Alertify",
  },
  description: "Alertify tells you when a heartbeat stops.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={dashboardFont.variable} suppressHydrationWarning>
      <body
        className="min-h-screen bg-bg font-sans text-base text-text antialiased"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
