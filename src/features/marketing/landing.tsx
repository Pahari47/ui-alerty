import Link from "next/link";
import { Logo } from "@/features/brand/logo";
import { navLinkClass, pillClass, textLinkClass, wordmarkClass } from "@/features/marketing/classes";
import { AlertsPreview } from "@/features/marketing/alerts-preview";
import { FeatureRow } from "@/features/marketing/feature-row";
import { HeroIntro } from "@/features/marketing/hero-intro";
import { HowItWorks } from "@/features/marketing/how-it-works";
import { InteractiveGridBackground } from "@/features/marketing/interactive-grid-background";
import { MonitoringTerminal } from "@/features/marketing/monitoring-terminal";
import { NightShiftFooterArt } from "@/features/marketing/night-shift/night-shift-footer-art";
import { SiteNav } from "@/features/marketing/site-nav";

export function Landing() {
  return (
    <div className="overflow-x-clip bg-bg text-text">
      <SiteNav />
      <main className="min-w-0">
        <section className="relative" aria-labelledby="home-title">
          <InteractiveGridBackground />
          <div className="relative mx-auto w-full min-w-0 max-w-6xl px-4 sm:px-6">
            <div className="grid w-full min-w-0 items-start gap-8 pt-4 pb-4 sm:pt-6 lg:grid-cols-2 lg:gap-12 lg:pt-8 lg:pb-8">
              <HeroIntro />
              <div className="min-w-0 pt-4 lg:pt-8">
                <MonitoringTerminal />
              </div>
            </div>
          </div>
        </section>

        <HowItWorks />
        <AlertsPreview />
        <FeatureRow />

        <section aria-labelledby="cta-title" className="border-t border-border">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <h2
              id="cta-title"
              className="max-w-xl text-[2rem] font-semibold leading-[1.1] tracking-[-0.03em] text-text sm:text-[2.75rem]"
            >
              Know when a scheduled job stops.
            </h2>
            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
              <Link href="/signup" className={pillClass}>
                Start free
              </Link>
              <Link href="/login" className={textLinkClass}>
                Log in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <NightShiftFooterArt />
        <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/" className={`${wordmarkClass} shrink-0`}>
              <Logo height={32} />
            </Link>
            <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-1">
              <Link href="/#how-it-works" className={navLinkClass}>
                How it works
              </Link>
              <Link href="/#alerts" className={navLinkClass}>
                Alerts
              </Link>
              <Link href="/pricing" className={navLinkClass}>
                Pricing
              </Link>
              <Link href="/login" className={navLinkClass}>
                Log in
              </Link>
              <Link href="/signup" className={navLinkClass}>
                Sign up
              </Link>
              <Link href="/privacy" className={navLinkClass}>
                Privacy policy
              </Link>
              <Link href="/terms" className={navLinkClass}>
                Terms of service
              </Link>
            </nav>
          </div>
          <p className="text-sm text-text-muted">© 2026 Alerty</p>
        </div>
      </footer>
    </div>
  );
}
