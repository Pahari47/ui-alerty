"use client";

import { motion } from "framer-motion";
import { JobMonitorList } from "./job-monitor-list";
import { gentleSpring } from "./springs";
import { TerminalCommand } from "./terminal-command";
import { TerminalHeader } from "./terminal-header";
import type { BackupPhase } from "./use-backup-phase";

export function TerminalWindow({ phase, play }: { phase: BackupPhase; play: boolean }) {
  return (
    <motion.div
      key={play ? "play" : "still"}
      className="min-w-0 rounded-[28px] border border-ink/15 bg-paper shadow-[0_28px_60px_-24px_color-mix(in_srgb,var(--color-ink)_24%,transparent)]"
      initial={play ? { opacity: 0, y: 14 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={gentleSpring}
    >
      <motion.div
        animate={play ? { y: [0, -4, 0] } : { y: 0 }}
        transition={
          play
            ? { duration: 7.5, repeat: Infinity, ease: "easeInOut", delay: 1.6 }
            : { duration: 0 }
        }
      >
        <TerminalHeader play={play} />
        <TerminalCommand play={play} />
        <JobMonitorList phase={phase} play={play} />
      </motion.div>
    </motion.div>
  );
}
