import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui/toast";
import { dashboardFont } from "@/features/auth/dashboard-font";
import { themeInitScript } from "@/features/theme/theme";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://alerty.in"),
  title: {
    default: "Alerty",
    template: "%s · Alerty",
  },
  description: "Alerty tells you when a heartbeat stops.",
  openGraph: {
    type: "website",
    siteName: "Alerty",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={dashboardFont.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className="min-h-screen bg-bg font-sans text-base text-text antialiased"
        suppressHydrationWarning
      >
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
