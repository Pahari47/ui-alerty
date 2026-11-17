"use client";

import { useRef } from "react";
import { usePlayMotion } from "@/features/marketing/use-play-motion";
import { AlertNotification } from "./alert-notification";
import "./terminal-stage.css";
import { TerminalWindow } from "./terminal-window";
import { useBackupPhase } from "./use-backup-phase";
import { useTerminalTilt } from "./use-terminal-tilt";

export function MonitoringTerminal() {
  const play = usePlayMotion();
  const phase = useBackupPhase(play);
  const stageRef = useRef<HTMLDivElement>(null);
  useTerminalTilt(stageRef);

  return (
    <div
      ref={stageRef}
      data-marketing-terminal
      aria-hidden
      className="m-stage relative mx-auto w-full min-w-0 max-w-[33rem] pt-16"
    >
      <div className="m-face">
        <TerminalWindow phase={phase} play={play} />
      </div>

      <div className="m-lag pointer-events-none absolute inset-x-0 top-0 z-10">
        <AlertNotification visible={phase === "down"} play={play} />
      </div>
    </div>
  );
}
