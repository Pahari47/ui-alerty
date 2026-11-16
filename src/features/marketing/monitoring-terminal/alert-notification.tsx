"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellIcon } from "./icons";
import { gentleSpring } from "./springs";

function EmphasisMarks() {
  return (
    <svg
      viewBox="0 0 36 32"
      className="absolute -top-3 left-0 h-7 w-8 text-blaze sm:-left-6"
      fill="none"
      aria-hidden
    >
      <path d="M12 26 16 14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M19 24 21 10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M26 22 26 11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function AlertCard({ play, introDelay }: { play: boolean; introDelay: number }) {
  const [enterDelay] = useState(introDelay);

  return (
    <motion.div
      className="pointer-events-none ml-auto w-[min(100%,16rem)] max-w-full"
      initial={play ? { opacity: 0, y: -12, x: 10 } : false}
      animate={{ opacity: 1, y: 0, x: 0 }}
      exit={{ opacity: 0, y: -10, x: 8 }}
      transition={{ ...gentleSpring, delay: play ? enterDelay : 0 }}
    >
      <div className="relative">
        <EmphasisMarks />
        <div className="flex items-start gap-3 rounded-2xl border border-ink/10 bg-paper px-3.5 py-3 shadow-[0_16px_40px_-18px_color-mix(in_srgb,var(--color-ink)_28%,transparent)]">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blaze/10 text-blaze">
            <BellIcon />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">Job stopped</span>
            <span className="mt-0.5 block text-sm text-ink/80">data-backup is late (2m)</span>
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export function AlertNotification({ visible, play }: { visible: boolean; play: boolean }) {
  const [holdIntro, setHoldIntro] = useState(true);

  useEffect(() => {
    if (!play) return;
    const timer = window.setTimeout(() => setHoldIntro(false), 4000);
    return () => window.clearTimeout(timer);
  }, [play]);

  return (
    <AnimatePresence>
      {visible ? (
        <AlertCard key="job-stopped" play={play} introDelay={play && holdIntro ? 1.45 : 0} />
      ) : null}
    </AnimatePresence>
  );
}
