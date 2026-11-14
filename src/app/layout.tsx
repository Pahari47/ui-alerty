import type { Metadata } from "next";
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
    <html lang="en">
      <body className="min-h-screen bg-paper font-sans text-base text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
