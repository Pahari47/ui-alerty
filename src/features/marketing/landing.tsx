import Link from "next/link";
import { pillClass, textLinkClass, wordmarkClass } from "@/features/marketing/classes";
import { FeatureRow } from "@/features/marketing/feature-row";
import { HeroIntro } from "@/features/marketing/hero-intro";
import { InteractiveGridBackground } from "@/features/marketing/interactive-grid-background";
import { MarketingMotion } from "@/features/marketing/marketing-motion";
import { MonitoringTerminal } from "@/features/marketing/monitoring-terminal";

export function Landing() {
  return (
    <MarketingMotion>
      <div className="overflow-x-clip bg-paper text-ink">
        <main className="min-w-0">
          <section className="relative flex min-w-0 flex-col lg:min-h-svh" aria-labelledby="home-title">
            <InteractiveGridBackground />
            <div className="relative mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col px-4 sm:px-6">
              <header className="min-w-0 py-4 sm:py-5">
                <nav aria-label="Site" className="flex min-w-0 items-center justify-between gap-3">
                  <Link href="/" className={wordmarkClass}>
                    Alertify
                  </Link>
                  <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                    <Link href="/login" className={textLinkClass}>
                      Log in
                    </Link>
                    <Link href="/signup" className={pillClass}>
                      Start free
                    </Link>
                  </div>
                </nav>
              </header>

              <div className="grid min-w-0 flex-1 items-center gap-10 py-4 sm:gap-12 sm:py-6 lg:grid-cols-2 lg:gap-8 lg:py-8">
                <HeroIntro />
                <div className="min-w-0">
                  <MonitoringTerminal />
                </div>
              </div>

              <FeatureRow />
            </div>
          </section>
        </main>

        <footer className="border-t border-ink/15">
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
