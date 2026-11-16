"use client";

import type { BackupPhase } from "./use-backup-phase";
import { JobMonitorRow } from "./job-monitor-row";

export function JobMonitorList({ phase, play }: { phase: BackupPhase; play: boolean }) {
  const backupDown = phase === "down";

  return (
    <div className="flex flex-col gap-3.5 px-4 py-4 sm:gap-4 sm:px-5 sm:py-5">
      <JobMonitorRow
        play={play}
        index={0}
        name="my-job"
        interval="Every 5 min"
        status="Running"
        tone="quiet"
        filled={13}
        icon="check"
        pulse
      />
      <JobMonitorRow
        play={play}
        index={1}
        name="data-backup"
        interval="Every 1 hour"
        status={backupDown ? "Down · 2m ago" : "Recovered"}
        tone={backupDown ? "down" : "quiet"}
        filled={backupDown ? 9 : 13}
        icon={backupDown ? "bell" : "check"}
      />
      <JobMonitorRow
        play={play}
        index={2}
        name="report-sync"
        interval="Every day"
        status="Recovered"
        tone="quiet"
        filled={13}
        icon="check"
      />
    </div>
  );
}
