import Link from "next/link";
import { textLinkClass, wordmarkClass } from "@/features/marketing/classes";
import { FeatureRow } from "@/features/marketing/feature-row";
import { HeroIntro } from "@/features/marketing/hero-intro";
import { InteractiveGridBackground } from "@/features/marketing/interactive-grid-background";
import { MarketingMotion } from "@/features/marketing/marketing-motion";
import { MonitoringTerminal } from "@/features/marketing/monitoring-terminal";
import { SiteNav } from "@/features/marketing/site-nav";

export function Landing() {
  return (
    <MarketingMotion>
      <div className="overflow-x-clip bg-bg text-text">
        <SiteNav />
        <main className="min-w-0">
          <section className="relative" aria-labelledby="home-title">
            <InteractiveGridBackground />
            <div className="relative mx-auto w-full min-w-0 max-w-6xl px-4 sm:px-6">
              <div className="grid w-full min-w-0 items-start gap-8 pt-4 pb-12 sm:pt-6 lg:grid-cols-2 lg:items-center lg:gap-12 lg:pt-8 lg:pb-16">
                <HeroIntro />
                <div className="min-w-0">
                  <MonitoringTerminal />
                </div>
              </div>
            </div>
          </section>

          <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-24">
            <div className="mx-auto w-full max-w-6xl px-4 pt-4 pb-2 sm:px-6">
              <h2 id="how-title" className="text-xl font-semibold tracking-tight text-text">
                How it works
              </h2>
              <p className="mt-2 max-w-xl text-base leading-7 text-text-muted">
                Create a monitor, add one line to the job, and get the alert when a ping is late.
              </p>
            </div>
          </section>

          <section id="alerts" aria-labelledby="alerts-title" className="scroll-mt-24">
            <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-4 sm:px-6">
              <h2 id="alerts-title" className="text-xl font-semibold tracking-tight text-text">
                Alerts
              </h2>
              <p className="mt-2 max-w-xl text-base leading-7 text-text-muted">
                A down alert, then a recovery alert when the next ping arrives.
              </p>
            </div>
          </section>

          <FeatureRow />
        </main>

        <footer className="border-t border-border">
          <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-1 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Link href="/" className={wordmarkClass}>
              Alertify
            </Link>
            <nav aria-label="Account" className="flex items-center gap-1">
              <Link href="/login" className={textLinkClass}>
                Log in
              </Link>
              <Link href="/signup" className={textLinkClass}>
                Sign up
              </Link>
            </nav>
          </div>
        </footer>
      </div>
    </MarketingMotion>
  );
}
