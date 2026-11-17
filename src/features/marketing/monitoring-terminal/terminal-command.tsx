"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import "./terminal-command.css";
import { CheckIcon } from "./icons";

const COMMAND = "curl -fsS -X POST 'https://ping.alertify.dev/ping/my-job'";

function CommandText({ value }: { value: string }) {
  const pieces = value.split("/");
  return pieces.map((piece, index) => (
    <span key={`${index}-${piece}`}>
      {index > 0 ? "/" : null}
      {piece}
      {index < pieces.length - 1 ? <wbr /> : null}
    </span>
  ));
}

function Caret({ blink }: { blink: boolean }) {
  return <span className={blink ? "m-caret" : "m-caret-still"} aria-hidden />;
}

export function TerminalCommand({ play }: { play: boolean }) {
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!play) return;

    let index = 0;
    let resultTimer = 0;
    const interval = window.setInterval(() => {
      index += 1;
      const next = Math.min(index, COMMAND.length);
      setCount(next);
      if (next >= COMMAND.length) {
        window.clearInterval(interval);
        resultTimer = window.setTimeout(() => setDone(true), 280);
      }
    }, 22);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(resultTimer);
    };
  }, [play]);

  const typed = play ? COMMAND.slice(0, count) : COMMAND;
  const showResult = !play || done;

  return (
    <div className="border-b border-border px-4 py-3 font-mono text-[11px] leading-5 text-text sm:px-5 sm:text-xs sm:leading-6">
      <div className="grid min-w-0 grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2 sm:gap-x-3">
        <span className="text-text-muted">1</span>
        <p className="min-w-0 [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
          <span className="text-text-muted">$ </span>
          <CommandText value={typed} />
          {!showResult ? <Caret blink={play} /> : null}
        </p>
        <span className="text-text-muted">2</span>
        <p className="min-w-0">
          {showResult ? (
            <motion.span
              className="inline-flex items-center gap-1.5 font-semibold text-up"
              initial={play ? { opacity: 0, y: 4 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
            >
              <CheckIcon />
              Ping received (22:14:03)
            </motion.span>
          ) : null}
        </p>
        <span className="text-text-muted">3</span>
        <p>{showResult ? <Caret blink={play} /> : null}</p>
      </div>
    </div>
  );
}
