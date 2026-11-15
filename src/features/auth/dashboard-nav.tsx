"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinkClass, navLinkCurrentClass } from "@/features/auth/classes";

const LINKS = [
  { href: "/", label: "Monitors" },
  { href: "/projects", label: "Projects" },
  { href: "/channels", label: "Channels" },
  { href: "/settings", label: "Settings" },
] as const;

function isCurrent(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/" || pathname.startsWith("/monitors/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Dashboard" className="flex flex-wrap gap-1">
      {LINKS.map((link) => {
        const current = isCurrent(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={current ? navLinkCurrentClass : navLinkClass}
            aria-current={current ? "page" : undefined}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
