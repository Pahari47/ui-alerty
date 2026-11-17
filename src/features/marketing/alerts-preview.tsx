import { CircleAlert, CircleCheck, Mail, MessagesSquare, Send, Webhook, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const DOWN_SUBJECT = "data-backup is down.";
const DOWN_TEXT = "data-backup is down. 2026-11-17 15:32:04 UTC";
const RECOVERY_SUBJECT = "data-backup has recovered.";
const RECOVERY_TEXT = "data-backup has recovered. 2026-11-17 15:34:18 UTC";

const CHANNELS: { name: string; icon: LucideIcon }[] = [
  { name: "Email", icon: Mail },
  { name: "Slack", icon: MessagesSquare },
  { name: "Telegram", icon: Send },
  { name: "Webhook", icon: Webhook },
];

function AlertLine({
  tone,
  title,
  detail,
}: {
  tone: "down" | "up";
  title: string;
  detail?: string;
}) {
  const Icon = tone === "down" ? CircleAlert : CircleCheck;
  return (
    <div className="flex gap-3 px-4 py-4">
      <Icon
        aria-hidden="true"
        className={`mt-0.5 size-4 shrink-0 ${tone === "down" ? "text-down" : "text-up"}`}
        strokeWidth={1.75}
      />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-text">{title}</p>
        {detail ? (
          <p className="mt-1 text-sm leading-6 text-text-muted tabular-nums">{detail}</p>
        ) : null}
      </div>
    </div>
  );
}

function ChannelColumn({
  name,
  icon: Icon,
  children,
  className = "",
}: {
  name: string;
  icon: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Icon aria-hidden="true" className="size-4 text-text-muted" strokeWidth={1.75} />
        <h3 className="text-sm font-semibold text-text">{name}</h3>
      </div>
      <div className="divide-y divide-border">{children}</div>
    </div>
  );
}

export function AlertsPreview() {
  return (
    <section id="alerts" aria-labelledby="alerts-title" className="scroll-mt-24">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <h2 id="alerts-title" className="text-xl font-semibold tracking-tight text-text">
          Alerts
        </h2>
        <p className="mt-2 max-w-xl text-base leading-7 text-text-muted">
          A late ping sends a down alert. The next ping sends the recovery. Email uses the sentence
          as the subject, and Slack posts the same sentence with the UTC time.
        </p>
        <div className="mt-8 overflow-hidden rounded-lg border border-border bg-surface">
          <div className="grid lg:grid-cols-2">
            <ChannelColumn name="Email" icon={Mail}>
              <AlertLine tone="down" title={DOWN_SUBJECT} detail={DOWN_TEXT} />
              <AlertLine tone="up" title={RECOVERY_SUBJECT} detail={RECOVERY_TEXT} />
            </ChannelColumn>
            <ChannelColumn name="Slack" icon={MessagesSquare} className="border-t border-border lg:border-t-0 lg:border-l">
              <AlertLine tone="down" title={DOWN_TEXT} />
              <AlertLine tone="up" title={RECOVERY_TEXT} />
            </ChannelColumn>
          </div>
        </div>
        <ul aria-label="Channels" className="mt-8 grid grid-cols-2 border-t border-border sm:grid-cols-4">
          {CHANNELS.map((channel) => (
            <li
              key={channel.name}
              className="flex min-h-11 items-center gap-2 border-border py-3 [&:nth-child(n+3)]:border-t sm:border-l sm:px-4 sm:[&:nth-child(n+3)]:border-t-0 sm:first:border-l-0"
            >
              <channel.icon aria-hidden="true" className="size-4 text-text-muted" strokeWidth={1.75} />
              <span className="text-sm font-medium text-text">{channel.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
