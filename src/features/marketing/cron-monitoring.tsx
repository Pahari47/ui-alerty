import Link from "next/link";
import { Logo } from "@/features/brand/logo";
import { inlineLinkClass, navLinkClass, wordmarkClass } from "@/features/marketing/classes";
import { SiteNav } from "@/features/marketing/site-nav";
import { cronCommand } from "@/features/monitors/snippets";

const SAMPLE_URL = "https://ping.alerty.in/your-token";

export function CronMonitoring() {
  const line = cronCommand({ type: "cron", expression: "0 6 * * *", timezone: "UTC" }, SAMPLE_URL);

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text">
      <SiteNav />
      <main className="min-w-0 flex-1">
        <article className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="max-w-[40rem]">
            <h1 className="text-page font-semibold tracking-tight text-text">Cron monitoring</h1>
            <p className="mt-3 text-base leading-7 text-text-muted">
              Add one line to a crontab. The job pings Alerty when it finishes, and a late ping sends an
              alert.
            </p>
            <ol className="mt-10 flex flex-col gap-8">
              <li className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3">
                <span className="pt-0.5 text-sm font-semibold text-accent tabular-nums">1</span>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold leading-snug tracking-[-0.02em] text-text">
                    Create a monitor
                  </h2>
                  <p className="mt-2 text-base leading-7 text-text">
                    Create a monitor, set a five-field schedule such as daily 06:00 UTC, and copy the ping
                    URL. The sample host is <code className="font-mono text-[0.875em]">{SAMPLE_URL}</code>.
                    The dashboard shows the real URL.
                  </p>
                </div>
              </li>
              <li className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3">
                <span className="pt-0.5 text-sm font-semibold text-accent tabular-nums">2</span>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold leading-snug tracking-[-0.02em] text-text">
                    Add the crontab line
                  </h2>
                  <p className="mt-2 text-base leading-7 text-text">
                    This is the crontab line for that daily 06:00 UTC schedule.
                  </p>
                  <pre className="mt-3 max-w-full overflow-x-auto rounded-lg border border-border bg-surface px-3 py-2 font-mono text-[13px] leading-6 whitespace-pre-wrap text-text">
                    <code>{line.command}</code>
                  </pre>
                  <p className="mt-3 text-base leading-7 text-text">
                    $? stays outside the quotes, so the shell sends the previous command&apos;s exit code.
                    The machine that runs cron has to fire at the same clock time as the monitor time zone.
                  </p>
                </div>
              </li>
              <li className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3">
                <span className="pt-0.5 text-sm font-semibold text-accent tabular-nums">3</span>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold leading-snug tracking-[-0.02em] text-text">
                    Late ping and recovery
                  </h2>
                  <p className="mt-2 text-base leading-7 text-text">
                    A late ping sends one down alert. The next successful ping sends one recovery. Posting
                    /fail is optional and is documented in{" "}
                    <Link href="/docs/cron" className={inlineLinkClass}>
                      cron
                    </Link>
                    .
                  </p>
                </div>
              </li>
            </ol>
            <p className="mt-10 text-base leading-7 text-text-muted">
              The{" "}
              <Link href="/docs/pinging-api" className={inlineLinkClass}>
                heartbeat API reference
              </Link>{" "}
              lists each path. Plans are on{" "}
              <Link href="/pricing" className={inlineLinkClass}>
                pricing
              </Link>
              .
            </p>
          </div>
        </article>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/" className={`${wordmarkClass} shrink-0`}>
              <Logo height={32} />
            </Link>
            <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-1">
              <Link href="/pricing" className={navLinkClass}>
                Pricing
              </Link>
              <Link href="/privacy" className={navLinkClass}>
                Privacy policy
              </Link>
              <Link href="/terms" className={navLinkClass}>
                Terms of service
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
