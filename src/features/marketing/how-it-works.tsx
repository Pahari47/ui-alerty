import { SetupTabs } from "@/features/marketing/setup-tabs";
import { cronCommand, curlCommand, pythonCommand } from "@/features/monitors/snippets";

const PING_URL = "https://ping.alertify.dev/ping/my-job";

const STEPS = [
  {
    title: "Create a monitor",
    body: "Set the schedule and a grace period. The monitor gets its own ping URL.",
  },
  {
    title: "Add one line to your job",
    body: "POST that URL when the cron, backup, or script finishes.",
  },
  {
    title: "Get alerted and get the recovery",
    body: "A late ping sends a down alert. The next ping sends the recovery.",
  },
];

export function HowItWorks() {
  const cron = cronCommand({ type: "cron", expression: "0 6 * * *", timezone: "UTC" }, PING_URL);

  return (
    <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-24">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-start lg:gap-16 lg:py-20">
        <div className="min-w-0">
          <h2 id="how-title" className="text-xl font-semibold tracking-tight text-text">
            How it works
          </h2>
          <ol className="mt-8">
            {STEPS.map((step, index) => (
              <li key={step.title} className={index > 0 ? "mt-6 border-t border-border pt-6" : undefined}>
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
        </div>
        <SetupTabs
          snippets={[
            { id: "curl", label: "curl", code: curlCommand(PING_URL) },
            { id: "python", label: "Python", code: pythonCommand(PING_URL) },
            { id: "cron", label: "cron", code: cron.command },
          ]}
        />
      </div>
    </section>
  );
}
