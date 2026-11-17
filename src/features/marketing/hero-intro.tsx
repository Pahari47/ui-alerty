"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { pillClass, textLinkClass } from "@/features/marketing/classes";
import { usePlayMotion } from "@/features/marketing/use-play-motion";

const item = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 260, damping: 28, mass: 0.8 },
  },
};

function StopsUnderline() {
  return (
    <svg
      viewBox="0 0 168 16"
      className="absolute -bottom-1 left-0 h-3 w-full text-accent"
      fill="none"
      aria-hidden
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

function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <path
        d="M3 8h10M9.5 4.5 13 8l-3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeroIntro() {
  const play = usePlayMotion();

  return (
    <motion.div
      key={play ? "play" : "still"}
      className="max-w-xl min-w-0"
      initial={play ? "hidden" : false}
      animate="show"
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } },
      }}
    >
      <motion.p
        variants={item}
        className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1.5 text-sm font-medium text-text"
      >
        <span className="size-1.5 rounded-full bg-accent" aria-hidden />
        Monitoring for Developers
      </motion.p>
      <motion.h1
        id="home-title"
        variants={item}
        className="mt-6 text-4xl font-extrabold leading-[1.02] tracking-[-0.035em] text-text sm:text-5xl lg:text-[3.35rem]"
      >
        <span className="block">Know when a</span>
        <span className="block">scheduled job</span>
        <span className="relative mt-1 inline-block pb-2 text-accent">
          stops.
          <StopsUnderline />
        </span>
      </motion.h1>
      <motion.p variants={item} className="mt-4 max-w-md min-w-0 text-base leading-7 text-text-muted">
        A cron, backup, or script pings Alertify when it finishes. If that ping is late, you get an
        alert. When it runs again, you get the recovery.
      </motion.p>
      <motion.div variants={item} className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link href="/signup" className={pillClass}>
          Start free
          <ArrowIcon />
        </Link>
        <Link href="/login" className={textLinkClass}>
          Log in
        </Link>
      </motion.div>
    </motion.div>
  );
}
