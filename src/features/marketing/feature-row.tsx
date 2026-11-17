"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { usePlayMotion } from "@/features/marketing/use-play-motion";

const iconClass =
  "size-7 text-accent transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0";

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M3.5 10h17M8 3.25v3.5M16 3.25v3.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function BarsIcon() {
  return (
    <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden>
      <path
        d="M5 19V11M10 19V7M15 19v-5M20 19V5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden>
      <path
        d="M6 9.5a6 6 0 1 1 12 0c0 5.2 1.6 5.8 1.6 7.5H4.4c0-1.7 1.6-2.3 1.6-7.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M10 18.5a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function LayersIcon() {
  return (
    <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden>
      <path
        d="m12 3.5 8.5 4.5L12 12.5 3.5 8 12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="m3.5 12 8.5 4.5L20.5 12" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
      <path d="m3.5 16 8.5 4.5 8.5-4.5" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

const FEATURES: { title: string; body: string; icon: () => ReactNode }[] = [
  {
    title: "The job checks in.",
    body: "It POSTs to its own URL on a fixed interval or a cron, with a grace period.",
    icon: CalendarIcon,
  },
  {
    title: "Silence is the signal.",
    body: "When the expected time passes, the monitor goes from up to down.",
    icon: BarsIcon,
  },
  {
    title: "You hear about both.",
    body: "A down alert, then a recovery alert when the next ping arrives.",
    icon: BellIcon,
  },
  {
    title: "Where it goes.",
    body: "Email, Slack, Telegram, or a webhook. Group monitors by client in a project.",
    icon: LayersIcon,
  },
];

export function FeatureRow() {
  const play = usePlayMotion();

  return (
    <section aria-label="How monitoring works" className="mt-auto pb-16 pt-2 lg:pb-20">
      <ul className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        {FEATURES.map((feature, index) => {
          const Icon = feature.icon;
          return (
            <motion.li
              key={play ? `${feature.title}-play` : feature.title}
              className="group min-w-0"
              initial={play ? { opacity: 0, y: 12 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -32px 0px" }}
              transition={{
                type: "spring",
                stiffness: 240,
                damping: 28,
                delay: play ? index * 0.06 : 0,
              }}
            >
              <Icon />
              <h2 className="mt-4 text-base font-bold text-text">{feature.title}</h2>
              <p className="mt-2 text-sm leading-6 text-text-muted">{feature.body}</p>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}
