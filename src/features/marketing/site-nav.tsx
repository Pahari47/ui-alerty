"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { RippleButton } from "@/components/ui/ripple-button";
import { Logo } from "@/features/brand/logo";
import { navLinkClass, textLinkClass, wordmarkClass } from "@/features/marketing/classes";
import { ThemeToggle } from "@/features/theme/theme-toggle";

const SECTION_LINKS = [{ href: "/pricing", label: "Pricing" }] as const;
const LOGIN_HREF = "/login";
const SIGNUP_HREF = "/signup";

function sectionLinkClass(current: boolean): string {
  return current
    ? "inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-accent"
    : navLinkClass;
}

export function SiteNav() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const solid = scrolled || open;

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-150 ${
        solid
          ? "border-b border-border bg-bg/85 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex w-full min-w-0 max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:gap-3 sm:px-6">
        <Link href="/" className={`${wordmarkClass} shrink-0`}>
          <Logo height={32} priority />
        </Link>
        <nav aria-label="Site" className="flex shrink-0 items-center gap-1 sm:gap-2">
          <div className="hidden items-center md:flex">
            {SECTION_LINKS.map((link) => {
              const current = link.href === pathname;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={current ? "page" : undefined}
                  className={sectionLinkClass(current)}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/docs"
              aria-current={pathname === "/docs" || pathname.startsWith("/docs/") ? "page" : undefined}
              className={sectionLinkClass(pathname === "/docs" || pathname.startsWith("/docs/"))}
            >
              Docs
            </Link>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 md:ml-10">
            <ThemeToggle />
            <a href={LOGIN_HREF} className={`${textLinkClass} max-sm:hidden`}>
              Log in
            </a>
            <RippleButton href={SIGNUP_HREF} documentLink className="shrink-0 px-3 sm:px-4">
              Start free
            </RippleButton>
          </div>
          <button
            type="button"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-text md:hidden"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? (
              <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
            ) : (
              <Menu aria-hidden="true" className="size-5" strokeWidth={1.75} />
            )}
          </button>
        </nav>
      </div>
      {open ? (
        <nav id="site-menu" aria-label="Sections" className="border-t border-border px-4 py-2 md:hidden">
          {SECTION_LINKS.map((link) => {
            const current = link.href === pathname;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={`${sectionLinkClass(current)} w-full`}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/docs"
            aria-current={pathname === "/docs" || pathname.startsWith("/docs/") ? "page" : undefined}
            className={`${sectionLinkClass(pathname === "/docs" || pathname.startsWith("/docs/"))} w-full`}
            onClick={() => setOpen(false)}
          >
            Docs
          </Link>
          <a href={LOGIN_HREF} className={`${textLinkClass} w-full sm:hidden`} onClick={() => setOpen(false)}>
            Log in
          </a>
        </nav>
      ) : null}
    </header>
  );
}
