"use client";

import { useEffect, useState } from "react";

export type BackupPhase = "down" | "recovered";

const DOWN_MS = 9000;
const RECOVERED_MS = 8000;

export function useBackupPhase(play: boolean): BackupPhase {
  const [phase, setPhase] = useState<BackupPhase>("down");

  useEffect(() => {
    if (!play) return;

    let current: BackupPhase = "down";
    let timer = 0;

    const schedule = () => {
      const wait = current === "down" ? DOWN_MS : RECOVERED_MS;
      timer = window.setTimeout(() => {
        current = current === "down" ? "recovered" : "down";
        setPhase(current);
        schedule();
      }, wait);
    };

    schedule();
    return () => window.clearTimeout(timer);
  }, [play]);

  return phase;
}
