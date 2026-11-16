"use client";

import { motion } from "framer-motion";
import { gentleSpring } from "./springs";

export function TerminalHeader({ play }: { play: boolean }) {
  return (
    <motion.div
      className="relative flex items-center border-b border-ink/10 px-4 py-3 sm:px-5"
      initial={play ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...gentleSpring, delay: play ? 0.12 : 0 }}
    >
      <span className="flex items-center gap-1.5" aria-hidden>
        <span className="size-2.5 rounded-full bg-blaze/80" />
        <span className="size-2.5 rounded-full bg-ink/20" />
        <span className="size-2.5 rounded-full bg-ink/10" />
      </span>
      <span className="pointer-events-none absolute inset-x-0 text-center text-sm font-medium text-ink/55">
        ~/monitoring
      </span>
    </motion.div>
  );
}
