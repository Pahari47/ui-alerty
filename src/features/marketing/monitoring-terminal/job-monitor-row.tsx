"use client";

import { AnimatePresence, motion } from "framer-motion";
import { HeartbeatTimeline } from "./heartbeat-timeline";
import { BellIcon, CheckIcon } from "./icons";
import { gentleSpring } from "./springs";

export function JobMonitorRow({
  name,
  interval,
  status,
  tone,
  filled,
  icon,
  pulse = false,
  index,
  play,
}: {
  name: string;
  interval: string;
  status: string;
  tone: "quiet" | "down";
  filled: number;
  icon: "check" | "bell";
  pulse?: boolean;
  index: number;
  play: boolean;
}) {
  const badgeClass =
    tone === "down" ? "bg-down-soft text-down" : "bg-up-soft text-up";
  const iconClass = tone === "down" ? "bg-down-soft text-down" : "bg-up-soft text-up";

  return (
    <motion.div
      className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 sm:grid-cols-[auto_7.75rem_minmax(0,1fr)_auto] sm:gap-x-3"
      initial={play ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...gentleSpring, delay: play ? 1.05 + index * 0.12 : 0 }}
    >
      <span className={`flex size-8 items-center justify-center rounded-full ${iconClass}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={icon}
            initial={play ? { opacity: 0, scale: 0.85 } : false}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.28 }}
            className="flex items-center justify-center"
          >
            {icon === "check" ? <CheckIcon /> : <BellIcon />}
          </motion.span>
        </AnimatePresence>
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-text">{name}</p>
        <p className="text-xs text-text-muted">{interval}</p>
      </div>
      <div className="col-span-3 min-w-0 sm:col-span-1 sm:col-start-3 sm:row-start-1">
        <HeartbeatTimeline
          filled={filled}
          pulse={pulse}
          play={play}
          delay={1.2 + index * 0.12}
        />
      </div>
      <span
        className={`col-start-3 row-start-1 inline-flex w-fit max-w-full items-center justify-center justify-self-end rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors duration-500 sm:col-start-4 ${badgeClass}`}
      >
        {status}
      </span>
    </motion.div>
  );
}
