import { Great_Vibes } from "next/font/google";
import Link from "next/link";
import { Logo } from "@/features/brand/logo";
import { navLinkClass, wordmarkClass } from "@/features/marketing/classes";
import { AlertsPreview } from "@/features/marketing/alerts-preview";
import { FeatureRow } from "@/features/marketing/feature-row";
import { HeroIntro } from "@/features/marketing/hero-intro";
import { HowItWorks } from "@/features/marketing/how-it-works";
import { InteractiveGridBackground } from "@/features/marketing/interactive-grid-background";
import { MonitoringTerminal } from "@/features/marketing/monitoring-terminal";
import { NightShiftFooterArt } from "@/features/marketing/night-shift/night-shift-footer-art";
import { SiteNav } from "@/features/marketing/site-nav";

const signatureFont = Great_Vibes({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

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

        <section aria-labelledby="cta-title">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 py-12 text-center sm:px-6 lg:py-16">
            <h2
              id="cta-title"
              className={`${signatureFont.className} w-full whitespace-nowrap text-[clamp(1.45rem,2.7vw,3rem)] leading-[1.35] text-text`}
            >
              “Unlike your 9 a.m. standup, our <span className="text-accent">alerts</span> are short and actually useful.”
            </h2>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/signup"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-on-accent shadow-[0_8px_18px_-10px_var(--brand)] transition duration-150 hover:-translate-y-1 hover:bg-accent-hover hover:shadow-[0_14px_24px_-8px_var(--brand)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-0 motion-reduce:transform-none"
              >
                Get started
              </Link>
              <Link
                href="/docs"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-border-strong bg-transparent px-5 text-sm font-semibold text-text transition duration-150 hover:-translate-y-1 hover:shadow-[0_14px_24px_-8px_var(--brand)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-0 motion-reduce:transform-none"
              >
                Documentation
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
