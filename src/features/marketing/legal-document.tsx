import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/features/brand/logo";
import { navLinkClass, wordmarkClass } from "@/features/marketing/classes";

const inlineLinkClass =
  "rounded-sm text-accent underline decoration-1 underline-offset-[3px] transition-colors duration-150 hover:text-accent-hover";

const footerLinks = [
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms of service" },
  { href: "/", label: "Home" },
] as const;

export function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  if (href.startsWith("/") && !href.startsWith("//")) {
    return (
      <Link href={href} className={inlineLinkClass}>
        {children}
      </Link>
    );
  }

  return (
    <a href={href} className={inlineLinkClass}>
      {children}
    </a>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-xl font-semibold leading-snug tracking-[-0.02em] text-text">
        {title}
      </h2>
      <div className="flex flex-col gap-3 text-base leading-7 text-text">{children}</div>
    </section>
  );
}

export function LegalDocument({
  title,
  current,
  updated = "18 November 2026",
  children,
}: {
  title: string;
  current: "/privacy" | "/terms";
  updated?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-6xl items-center px-4 py-2 sm:px-6">
          <Link href="/" className={`${wordmarkClass} shrink-0`}>
            <Logo height={32} priority />
          </Link>
        </div>
      </header>
      <main className="flex-1">
        <article className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-[42rem]">
            <h1 className="text-[2rem] font-semibold leading-[1.15] tracking-[-0.03em] text-text">
              {title}
            </h1>
            <p className="mt-3 text-base text-text-muted">Last updated {updated}</p>
            <div className="mt-8 flex flex-col gap-8">{children}</div>
          </div>
        </article>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-1">
            {footerLinks.map((link) =>
              link.href === current ? (
                <span key={link.href} className={navLinkClass} aria-current="page">
                  {link.label}
                </span>
              ) : (
                <Link key={link.href} href={link.href} className={navLinkClass}>
                  {link.label}
                </Link>
              ),
            )}
          </nav>
        </div>
      </footer>
    </div>
  );
}
