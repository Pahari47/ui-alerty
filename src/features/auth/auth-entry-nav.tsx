import Link from "next/link";
import { Logo } from "@/features/brand/logo";
import { navLinkClass, wordmarkClass } from "@/features/marketing/classes";
import { ThemeToggle } from "@/features/theme/theme-toggle";

export function AuthEntryNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg">
      <div className="mx-auto flex w-full min-w-0 max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:gap-3 sm:px-6">
        <Link href="/" prefetch={false} aria-label="Alerty" className={`${wordmarkClass} shrink-0`}>
          <Logo height={32} alt="" priority />
        </Link>
        <nav aria-label="Site" className="flex shrink-0 items-center">
          <Link href="/pricing" prefetch={false} className={navLinkClass}>
            Pricing
          </Link>
          <Link href="/docs" prefetch={false} className={navLinkClass}>
            Docs
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
