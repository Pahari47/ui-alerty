"use client";

import { motion } from "framer-motion";
import "./heartbeat-timeline.css";

export const BAR_COUNT = 13;

export function HeartbeatTimeline({
  filled,
  pulse,
  play,
  delay,
}: {
  filled: number;
  pulse: boolean;
  play: boolean;
  delay: number;
}) {
  return (
    <motion.div
      className="flex w-full min-w-0 items-center gap-[3px]"
      aria-hidden
      animate={play && pulse ? { x: [0, -4, 0] } : { x: 0 }}
      transition={
        play && pulse
          ? { duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 1.8 }
          : { duration: 0 }
      }
    >
      {Array.from({ length: BAR_COUNT }, (_, index) => {
        const active = index < filled;
        return (
          <motion.span
            key={index}
            className="block h-[7px] w-2 max-w-2.5 min-w-0 flex-1 basis-0 sm:w-[11px] sm:max-w-none sm:flex-none sm:basis-auto"
            style={{ originX: 0 }}
            initial={play ? { scaleX: 0.15, opacity: 0.3 } : false}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 280,
              damping: 24,
              delay: play ? delay + index * 0.03 : 0,
            }}
          >
            <span
              className={`block h-full w-full rounded-[2px] transition-colors duration-700 ${
                active ? "bg-blaze" : "bg-ink/15"
              } ${play && pulse && active ? "m-beat" : ""}`}
              style={{ ["--i" as string]: index }}
            />
          </motion.span>
        );
      })}
    </motion.div>
  );
}
