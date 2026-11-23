import { InteractiveHoverButton } from "@/components/ui/interactive-hover-button";
import { RippleButton } from "@/components/ui/ripple-button";
import { PingCommand } from "@/features/marketing/ping-command";

const SIGNUP_HREF = "/signup";

function StopsUnderline() {
  return (
    <svg
      viewBox="0 0 168 16"
      className="absolute -bottom-1 left-0 h-3 w-full text-accent"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 9c12-6 22 5 34 0s20-6 34 0 22 6 34 0 20-5 32-1 16 4 28 1"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M10 13c14-4 20 3 32 0s18-3 32 0 18 3 30 0 16-2 24 0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.9"
      />
    </svg>
  );
}

export function HeroIntro() {
  return (
    <div className="max-w-xl min-w-0">
      <p className="inline-flex items-center gap-2 rounded-md bg-accent-soft px-3 py-1.5 text-sm font-medium text-text">
        <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
        Monitoring for Developers
      </p>
      <h1
        id="home-title"
        className="mt-5 text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.045em] text-text sm:text-5xl lg:text-[4rem]"
      >
        <span className="block">Know when a</span>
        <span className="block">scheduled job</span>
        <span className="relative mt-1 inline-block pb-2 text-accent">
          stops.
          <StopsUnderline />
        </span>
      </h1>
      <p className="mt-4 max-w-md min-w-0 text-base leading-7 text-text-muted">
        A cron job pings Alerty when it finishes. A late ping sends an alert. The next run sends the
        recovery.
      </p>
      <PingCommand />
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
        <InteractiveHoverButton href={SIGNUP_HREF} documentLink className="rounded-none">
          Start free
        </InteractiveHoverButton>
        <RippleButton href="/docs" className="rounded-none">
          Documentation
        </RippleButton>
      </div>
    </div>
  );
}
