import type { ReactNode } from "react";
import { SiteNav } from "@/features/marketing/site-nav";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg text-text">
      <SiteNav />
      <main>{children}</main>
    </div>
  );
}
