import { Highlighter } from "@/components/ui/highlighter";
import { SetupTabs } from "@/features/marketing/setup-tabs";
import { cronCommand, curlCommand, pythonCommand } from "@/features/monitors/snippets";

const PING_URL = "https://alerty.in/ping/my-job";

const STEPS = [
  {
    title: "Create a monitor",
    body: (
      <>
        Set the schedule and a <Highlighter action="underline" color="var(--brand)">grace period</Highlighter>.
        The monitor gets its own ping URL.
      </>
    ),
  },
  {
    title: "Add one line to your job",
    body: (
      <>
        POST that URL when the cron, <Highlighter action="highlight" color="var(--marker)">backup</Highlighter>,
        or script finishes.
      </>
    ),
  },
  {
    title: "Get alerted and get the recovery",
    body: (
      <>
        A late ping sends a down alert. The next ping sends the{" "}
        <Highlighter action="underline" color="var(--brand)">recovery</Highlighter>.
      </>
    ),
  },
];

export function HowItWorks() {
  const cron = cronCommand({ type: "cron", expression: "0 6 * * *", timezone: "UTC" }, PING_URL);

  return (
    <section id="how-it-works" aria-label="How it works" className="scroll-mt-24">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <ol className="grid gap-8 sm:grid-cols-3 sm:gap-6">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <div className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3">
                <span className="pt-0.5 text-sm font-semibold text-accent tabular-nums">{index + 1}</span>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-text">{step.title}</h3>
                  <p className="mt-1 text-base leading-7 text-text-muted">{step.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-12">
          <SetupTabs
            snippets={[
              { id: "curl", label: "curl", code: curlCommand(PING_URL) },
              { id: "python", label: "Python", code: pythonCommand(PING_URL) },
              { id: "cron", label: "cron", code: cron.command },
            ]}
          />
        </div>
      </div>
    </section>
  );
}
