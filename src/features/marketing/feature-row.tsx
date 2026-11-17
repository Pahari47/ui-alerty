import { Bell, Calendar, ChartColumn, Layers, type LucideIcon } from "lucide-react";

const FEATURES: { title: string; body: string; icon: LucideIcon }[] = [
  {
    title: "The job checks in.",
    body: "It POSTs to its own URL on a fixed interval or a cron, with a grace period.",
    icon: Calendar,
  },
  {
    title: "Silence is the signal.",
    body: "When the expected time passes, the monitor goes from up to down.",
    icon: ChartColumn,
  },
  {
    title: "You hear about both.",
    body: "A down alert, then a recovery alert when the next ping arrives.",
    icon: Bell,
  },
  {
    title: "Where it goes.",
    body: "Email, Slack, Telegram, or a webhook. Group monitors by client in a project.",
    icon: Layers,
  },
];

export function FeatureRow() {
  return (
    <section aria-label="How monitoring works" className="border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <ul className="grid sm:grid-cols-2">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            const borders = [
              "flex gap-4 py-6",
              index % 2 === 1 ? "sm:border-l sm:border-border sm:pl-8" : "sm:pr-8",
              index === 1 ? "border-t border-border sm:border-t-0" : "",
              index > 1 ? "border-t border-border" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <li key={feature.title} className={borders}>
                <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-text" strokeWidth={1.75} />
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-text">{feature.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-text-muted">{feature.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
