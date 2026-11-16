"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Bell, Folder, Settings, type LucideIcon } from "lucide-react";
import { cx } from "@/components/ui/cx";

const LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/monitors", label: "Monitors", icon: Activity },
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/channels", label: "Channels", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isCurrent(pathname: string, href: string): boolean {
  if (href === "/monitors") {
    return pathname === "/monitors" || pathname.startsWith("/monitors/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    onNavigate?.();
  }, [pathname, onNavigate]);

  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      {LINKS.map((link) => {
        const current = isCurrent(pathname, link.href);
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current ? "page" : undefined}
            className={cx(
              "group/nav relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink transition-colors duration-150 hover:bg-ink/5",
              "md:group-data-[collapsed=true]/sidebar:justify-center md:group-data-[collapsed=true]/sidebar:px-0",
              current && "bg-ink/[0.04] font-semibold",
            )}
            onClick={() => {
              onNavigate?.();
            }}
          >
            <span
              aria-hidden="true"
              className={cx(
                "absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-blaze",
                current ? "opacity-100" : "opacity-0",
                "md:group-data-[collapsed=true]/sidebar:hidden",
              )}
            />
            <Icon
              aria-hidden="true"
              className={cx("size-[18px] shrink-0", current ? "text-blaze" : "text-ink")}
              strokeWidth={1.75}
            />
            <span className="truncate md:group-data-[collapsed=true]/sidebar:sr-only">{link.label}</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-full z-50 ml-2 hidden -translate-y-1/2 rounded-md border border-line bg-card px-2 py-1 text-xs font-medium whitespace-nowrap text-ink opacity-0 transition-opacity duration-150 md:group-data-[collapsed=true]/sidebar:block md:group-hover/nav:opacity-100 md:group-focus-visible/nav:opacity-100"
            >
              {link.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
