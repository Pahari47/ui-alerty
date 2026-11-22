"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Award, Bell, Folder, Settings, type LucideIcon } from "lucide-react";
import { cx } from "@/components/ui/cx";

const LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/monitors", label: "Monitors", icon: Activity },
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/channels", label: "Channels", icon: Bell },
  { href: "/badges", label: "Badges", icon: Award },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isCurrent(pathname: string, href: string): boolean {
  if (href === "/monitors") {
    return pathname === "/monitors" || pathname.startsWith("/monitors/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNav({
  onNavigate,
  documentLinks = false,
}: {
  onNavigate?: () => void;
  documentLinks?: boolean;
}) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    onNavigate?.();
  }, [pathname, onNavigate]);

  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-0.5">
      {LINKS.map((link) => {
        const current = isCurrent(pathname, link.href);
        const Icon = link.icon;
        const className = cx(
          "group/nav relative flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors duration-150",
          "md:group-data-[collapsed=true]/sidebar:justify-center md:group-data-[collapsed=true]/sidebar:px-0",
          current
            ? "bg-nav-active text-nav-active-text"
            : "text-text-muted hover:bg-border hover:text-text-subtle",
        );
        const content = (
          <>
            <span
              aria-hidden="true"
              className={cx(
                "absolute top-2.5 bottom-2.5 left-0 w-0.5 rounded-full bg-nav-active-text transition-opacity duration-150",
                current ? "opacity-100" : "opacity-0",
                "md:group-data-[collapsed=true]/sidebar:hidden",
              )}
            />
            <Icon
              aria-hidden="true"
              className={cx(
                "size-[18px] shrink-0",
                current ? "text-nav-active-text" : "text-text-muted group-hover/nav:text-text-subtle",
              )}
              strokeWidth={1.75}
            />
            <span className="truncate md:group-data-[collapsed=true]/sidebar:sr-only">{link.label}</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-full z-50 ml-2 hidden -translate-y-1/2 rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium whitespace-nowrap text-text opacity-0 shadow-md transition-opacity duration-150 md:group-data-[collapsed=true]/sidebar:block md:group-hover/nav:opacity-100 md:group-focus-visible/nav:opacity-100"
            >
              {link.label}
            </span>
          </>
        );
        if (documentLinks) {
          return (
            <a
              key={link.href}
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={className}
              onClick={() => {
                onNavigate?.();
              }}
            >
              {content}
            </a>
          );
        }
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current ? "page" : undefined}
            className={className}
            onClick={() => {
              onNavigate?.();
            }}
          >
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
