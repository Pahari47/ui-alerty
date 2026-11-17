"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { formatExact, formatRelative } from "@/lib/time";

function subscribe(): () => void {
  return () => {};
}

function useLocaleClock(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export function Timestamp({ value }: { value: string }) {
  const ready = useLocaleClock();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 30000);
    const frame = window.requestAnimationFrame(update);
    return () => {
      window.clearInterval(timer);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  if (!ready || now === null) {
    return (
      <time dateTime={value} className="inline-block min-w-[6.5rem] align-middle tabular-nums">
        <span className="sr-only">{value}</span>
        <span aria-hidden="true" className="inline-block h-3 w-16 rounded-sm bg-surface-muted" />
      </time>
    );
  }

  const exact = formatExact(value);
  return (
    <time dateTime={value} title={exact} className="tabular-nums">
      {formatRelative(value, now)}
    </time>
  );
}
