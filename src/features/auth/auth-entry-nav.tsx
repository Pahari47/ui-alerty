import { Logo } from "@/features/brand/logo";
import { navLinkClass, wordmarkClass } from "@/features/marketing/classes";
import { ThemeToggle } from "@/features/theme/theme-toggle";

export function AuthEntryNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg">
      <div className="mx-auto flex w-full min-w-0 max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:gap-3 sm:px-6">
        <a href="/" aria-label="Alerty" className={`${wordmarkClass} shrink-0`}>
          <Logo height={32} alt="" priority />
        </a>
        <nav aria-label="Site" className="flex shrink-0 items-center">
          <a href="/pricing" className={navLinkClass}>
            Pricing
          </a>
          <a href="/docs" className={navLinkClass}>
            Docs
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
