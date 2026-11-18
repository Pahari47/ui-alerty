import { cx } from "@/components/ui/cx";
import type { ChannelType } from "@/features/channels/types";

function markClass(active: boolean, className?: string): string {
  return cx(
    className ?? "size-10",
    "shrink-0 transition-[opacity,filter] duration-150",
    !active && "opacity-40 grayscale",
  );
}

function EmailMark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 48 48" className={className}>
      <path fill="#4caf50" d="M45 16.2 40 18.95 35 23.7V40h7c1.657 0 3-1.343 3-3V16.2z" />
      <path fill="#1e88e5" d="M3 16.2l3.614 1.71L13 23.7V40H6c-1.657 0-3-1.343-3-3V16.2z" />
      <path fill="#e53935" d="M35 11.2 24 19.45 13 11.2 12 17l1 6.7L24 31.95 35 23.7 36 17z" />
      <path
        fill="#c62828"
        d="M3 12.298V16.2l10 7.5V11.2L9.876 8.859C9.132 8.301 8.228 8 7.298 8 4.924 8 3 9.924 3 12.298z"
      />
      <path
        fill="#fbc02d"
        d="M45 12.298V16.2l-10 7.5V11.2l3.124-2.341C38.868 8.301 39.772 8 40.702 8 43.076 8 45 9.924 45 12.298z"
      />
    </svg>
  );
}

function SlackMark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 127 127" className={className}>
      <path
        fill="#E01E5A"
        d="M27.2 80c0 7.3-5.9 13.2-13.2 13.2C6.7 93.2.8 87.3.8 80c0-7.3 5.9-13.2 13.2-13.2h13.2V80z"
      />
      <path
        fill="#E01E5A"
        d="M33.8 80c0-7.3 5.9-13.2 13.2-13.2 7.3 0 13.2 5.9 13.2 13.2v33c0 7.3-5.9 13.2-13.2 13.2-7.3 0-13.2-5.9-13.2-13.2V80z"
      />
      <path
        fill="#36C5F0"
        d="M47 27c-7.3 0-13.2-5.9-13.2-13.2C33.8 6.5 39.7.6 47 .6c7.3 0 13.2 5.9 13.2 13.2V27H47z"
      />
      <path
        fill="#36C5F0"
        d="M47 33.7c7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2H14C6.7 60.1.8 54.2.8 46.9c0-7.3 5.9-13.2 13.2-13.2H47z"
      />
      <path
        fill="#2EB67D"
        d="M99.9 46.9c0-7.3 5.9-13.2 13.2-13.2 7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2H99.9V46.9z"
      />
      <path
        fill="#2EB67D"
        d="M93.3 46.9c0 7.3-5.9 13.2-13.2 13.2-7.3 0-13.2-5.9-13.2-13.2V13.8C66.9 6.5 72.8.6 80.1.6c7.3 0 13.2 5.9 13.2 13.2V46.9z"
      />
      <path
        fill="#ECB22E"
        d="M80.1 99.9c7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2-7.3 0-13.2-5.9-13.2-13.2V99.9H80.1z"
      />
      <path
        fill="#ECB22E"
        d="M80.1 93.3c-7.3 0-13.2-5.9-13.2-13.2 0-7.3 5.9-13.2 13.2-13.2h33.1c7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2H80.1z"
      />
    </svg>
  );
}

function DiscordMark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className={className}>
      <path
        fill="#5865F2"
        d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"
      />
    </svg>
  );
}

function TeamsMark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 256 239" className={className}>
      <path
        fill="#5059C9"
        d="M178.563 89.302h66.125c6.248 0 11.312 5.064 11.312 11.312v60.231c0 22.96-18.613 41.573-41.573 41.573h-.197c-22.96.003-41.576-18.607-41.579-41.567V95.214c0-3.265 2.647-5.912 5.912-5.912z"
      />
      <circle fill="#5059C9" cx="223.256" cy="50.605" r="26.791" />
      <circle fill="#7B83EB" cx="139.907" cy="38.698" r="38.698" />
      <path
        fill="#7B83EB"
        d="M191.506 89.302H82.355c-6.173.153-11.056 5.276-10.913 11.449v68.697c-.862 37.044 28.445 67.785 65.488 68.691 37.043-.907 66.35-31.647 65.489-68.691V100.751c.143-6.173-4.74-11.296-10.913-11.449z"
      />
      <path
        fill="#4B53BC"
        d="M10.913 53.581h109.151c6.027 0 10.913 4.886 10.913 10.913v109.151c0 6.027-4.886 10.913-10.913 10.913H10.913C4.886 184.558 0 179.672 0 173.645V64.494c0-6.027 4.886-10.913 10.913-10.913z"
      />
      <polygon
        fill="#FFFFFF"
        points="94.208 95.125 72.388 95.125 72.388 154.541 58.487 154.541 58.487 95.125 36.769 95.125 36.769 83.599 94.208 83.599"
      />
    </svg>
  );
}

function TelegramMark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className={className}>
      <path
        fill="#26A5E4"
        d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
      />
    </svg>
  );
}

function NtfyMark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className={className}>
      <path
        fill="#317F43"
        d="M12.597 13.693v2.156h6.205v-2.156ZM5.183 6.549v2.363l3.591 1.901.023.01-.023.009-3.591 1.901v2.35l.386-.211 5.456-2.969V9.729ZM3.659 2.037C1.915 2.037.42 3.41.42 5.154v.002L.438 18.73 0 21.963l5.956-1.583h14.806c1.744 0 3.238-1.374 3.238-3.118V5.154c0-1.744-1.493-3.116-3.237-3.117h-.001zm0 2.2h17.104c.613.001 1.037.447 1.037.917v12.108c0 .47-.424.916-1.038.916H5.633l-3.026.915.031-.179-.017-13.76c0-.47.424-.917 1.038-.917z"
      />
    </svg>
  );
}

function PagerDutyMark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className={className}>
      <path
        fill="#06AC38"
        d="M16.965 1.18C15.085.164 13.769 0 10.683 0H3.73v14.55h6.926c2.743 0 4.8-.164 6.61-1.37 1.975-1.303 3.004-3.484 3.004-6.007 0-2.716-1.262-4.896-3.305-5.994zm-5.5 10.326h-4.21V3.113l3.977.003c3.62 0 5.43 1.26 5.43 4.17 0 2.883-1.79 4.22-5.197 4.22zM3.73 17.61h3.525V24H3.73Z"
      />
    </svg>
  );
}

function AppriseMark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className={className}>
      <circle cx="12" cy="12" r="12" fill="#46A5C3" />
      <path
        fill="#101418"
        d="M8.05 9.55h1.7l4.6-3.08c.52-.35 1.2.03 1.2.65v9.76c0 .62-.68 1-1.2.65l-4.6-3.08H8.05c-.69 0-1.25-.56-1.25-1.25v-2.4c0-.69.56-1.25 1.25-1.25z"
      />
      <path
        fill="#101418"
        d="M8.3 14.55h1.5l.82 2.62c.14.44-.19.88-.66.88h-1.4c-.36 0-.67-.25-.77-.6l-.55-2.1c-.12-.46.22-.8.66-.8z"
      />
      <path
        fill="#FFFFFF"
        d="M12.05 8.85h1.12l1.68 4.35h-1.02l-.34-.92h-1.76l-.34.92H10.37l1.68-4.35zm.56 1.22-.55 1.55h1.1l-.55-1.55z"
      />
    </svg>
  );
}

function WebhookMark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className={className}>
      <rect x="7.1" y="1.5" width="2.3" height="6" rx="1.15" fill="currentColor" />
      <rect x="14.6" y="1.5" width="2.3" height="6" rx="1.15" fill="currentColor" />
      <rect x="4.5" y="6.5" width="15" height="10.5" rx="2.5" fill="currentColor" />
      <rect x="10.85" y="15.5" width="2.3" height="7" rx="1.15" fill="currentColor" />
    </svg>
  );
}

export function ChannelMark({
  type,
  active,
  className,
}: {
  type: ChannelType;
  active: boolean;
  className?: string;
}) {
  const mark = markClass(active, className);
  if (type === "email") return <EmailMark className={mark} />;
  if (type === "slack") return <SlackMark className={mark} />;
  if (type === "discord") return <DiscordMark className={mark} />;
  if (type === "msteams") return <TeamsMark className={mark} />;
  if (type === "telegram") return <TelegramMark className={mark} />;
  if (type === "ntfy") return <NtfyMark className={mark} />;
  if (type === "pagerduty") return <PagerDutyMark className={mark} />;
  if (type === "apprise") return <AppriseMark className={mark} />;
  return <WebhookMark className={mark} />;
}
