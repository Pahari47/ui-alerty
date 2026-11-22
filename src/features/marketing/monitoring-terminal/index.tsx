"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { usePlayMotion } from "@/features/marketing/use-play-motion";
import "./terminal-story.css";

const COMMAND = "curl -fsS -X POST 'https://alerty.in/ping/my-job'";
const BAR_COUNT = 13;
const MONITORS = [
  { name: "my-job", interval: "Every 5 min" },
  { name: "data-backup", interval: "Every 1 hour" },
  { name: "report-sync", interval: "Every day" },
] as const;

type Phase = "typing" | "ping" | "bars" | "steady" | "down" | "recover";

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

function filledBars(index: number, phase: Phase, revealed: number): number {
  if (phase === "steady" || phase === "recover") return BAR_COUNT;
  if (phase === "typing" || phase === "ping") return 0;
  if (phase === "down") return index === 1 ? 9 : BAR_COUNT;
  const start = index * BAR_COUNT;
  return Math.max(0, Math.min(BAR_COUNT, revealed - start));
}

function statusFor(index: number, phase: Phase): { tone: "up" | "down"; label: string } {
  if (index === 1 && phase === "down") return { tone: "down", label: "Down · 2m ago" };
  if (index === 0) return { tone: "up", label: "Running" };
  return { tone: "up", label: "Recovered" };
}

function StatusLabel({ tone, label }: { tone: "up" | "down"; label: string }) {
  const Icon = tone === "down" ? CircleAlert : CircleCheck;
  const toneClass = tone === "down" ? "text-down" : "text-up";
  return (
    <span key={label} className={`term-fade inline-flex items-center gap-1 text-xs font-medium ${toneClass}`}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.75} />
      {label}
    </span>
  );
}

function TerminalFrame({
  phase,
  typed,
  revealed,
  animate,
}: {
  phase: Phase;
  typed: number;
  revealed: number;
  animate: boolean;
}) {
  const showPing = phase !== "typing";
  const alertVisible = phase === "down" || phase === "recover";
  const alertTone = phase === "down" ? "down" : "up";
  const alertText = phase === "down" ? "data-backup is down." : "data-backup has recovered.";

  return (
    <div className="term-stage mx-auto w-full min-w-0 max-w-[33rem]" aria-hidden="true">
      <div className="term-ground" />
      <div className="term-slab relative pt-14">
        <div className="pointer-events-none absolute top-0 right-0 z-10 w-[min(100%,16rem)]">
          <div
            className={`transition-[opacity,transform] duration-200 motion-reduce:transition-none ${
              alertVisible ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
            }`}
          >
            <div
              key={alertText}
              className={`term-fade flex items-start gap-2.5 rounded-lg border border-border bg-surface px-3 py-2.5 ${
                alertTone === "down" ? "text-down" : "text-up"
              }`}
            >
              {alertTone === "down" ? (
                <CircleAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
              ) : (
                <CircleCheck className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
              )}
              <span className="text-sm font-medium text-text">{alertText}</span>
            </div>
          </div>
        </div>

      <div className="term-panel relative min-w-0 rounded-lg border border-border bg-surface">
        <div className="relative flex items-center border-b border-border px-4 py-3">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-border-strong" />
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-surface-muted" />
          </span>
          <span className="pointer-events-none absolute inset-x-0 text-center font-mono text-xs text-text-muted">
            ~/monitoring
          </span>
        </div>
        <div className="border-b border-border px-4 py-3 font-mono text-[13px] leading-6 text-text">
          <div className="grid min-w-0 grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3">
            <span className="text-text-muted">1</span>
            <p className="min-w-0 [overflow-wrap:anywhere]">
              <span className="text-text-muted">$ </span>
              <CommandText value={COMMAND.slice(0, typed)} />
              {animate && phase === "typing" ? <span className="term-caret" /> : null}
            </p>
            <span className="text-text-muted">2</span>
            <p className="min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 font-medium text-up transition-opacity duration-200 motion-reduce:transition-none ${
                  showPing ? "opacity-100" : "opacity-0"
                }`}
              >
                <CircleCheck aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.75} />
                Ping received
              </span>
            </p>
            <span className="text-text-muted">3</span>
            <p>{showPing ? <span className={animate ? "term-caret" : "term-caret-still"} /> : null}</p>
          </div>
        </div>
        <div className="flex flex-col gap-4 px-4 py-4">
          {MONITORS.map((monitor, index) => {
            const filled = filledBars(index, phase, revealed);
            const status = statusFor(index, phase);
            const Icon = status.tone === "down" ? CircleAlert : CircleCheck;
            const iconClass = status.tone === "down" ? "bg-down-soft text-down" : "bg-up-soft text-up";
            return (
              <div
                key={monitor.name}
                className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 sm:grid-cols-[auto_7.75rem_minmax(0,1fr)_auto] sm:gap-x-3"
              >
                <span className={`flex size-8 items-center justify-center rounded-full ${iconClass}`}>
                  <Icon className="size-3.5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-text">{monitor.name}</p>
                  <p className="text-xs text-text-muted">{monitor.interval}</p>
                </div>
                <div className="col-span-3 flex min-w-0 items-center gap-[3px] sm:col-span-1 sm:col-start-3 sm:row-start-1">
                  {Array.from({ length: BAR_COUNT }, (_, bar) => {
                    const on = bar < filled;
                    return (
                      <span key={bar} className="relative h-[7px] min-w-0 flex-1">
                        <span className="absolute inset-0 rounded-[2px] bg-border" />
                        <span
                          className={`absolute inset-0 origin-left rounded-[2px] bg-up transition-transform duration-200 motion-reduce:transition-none ${
                            on ? "scale-x-100" : "scale-x-0"
                          }`}
                        />
                      </span>
                    );
                  })}
                </div>
                <span className="col-start-3 row-start-1 justify-self-end sm:col-start-4">
                  <StatusLabel tone={status.tone} label={status.label} />
                </span>
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
}

function TerminalStory() {
  const [typed, setTyped] = useState(0);
  const [phase, setPhase] = useState<Phase>("typing");
  const [revealed, setRevealed] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timers = new Set<number>();
    const intervals = new Set<number>();
    const later = (ms: number, fn: () => void) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (!cancelled) fn();
      }, ms);
      timers.add(id);
    };
    const every = (ms: number, fn: () => void) => {
      const id = window.setInterval(fn, ms);
      intervals.add(id);
      return id;
    };

    let index = 0;
    const typer = every(18, () => {
      index += 1;
      const next = Math.min(index, COMMAND.length);
      setTyped(next);
      if (next < COMMAND.length) return;
      window.clearInterval(typer);
      intervals.delete(typer);
      later(320, () => setPhase("ping"));
      later(680, () => {
        setPhase("bars");
        let shown = 0;
        const filler = every(48, () => {
          shown += 1;
          setRevealed(shown);
          if (shown < BAR_COUNT * MONITORS.length) return;
          window.clearInterval(filler);
          intervals.delete(filler);
          later(700, () => setPhase("steady"));
          later(2200, () => cycle());
        });
      });
    });

    function cycle() {
      if (cancelled) return;
      setPhase("down");
      later(2400, () => {
        setPhase("recover");
        later(1800, () => {
          setPhase("steady");
          later(1600, cycle);
        });
      });
    }

    return () => {
      cancelled = true;
      intervals.forEach((id) => window.clearInterval(id));
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  return <TerminalFrame phase={phase} typed={typed} revealed={revealed} animate />;
}

export function MonitoringTerminal() {
  const play = usePlayMotion();
  if (!play) {
    return (
      <TerminalFrame
        phase="steady"
        typed={COMMAND.length}
        revealed={BAR_COUNT * MONITORS.length}
        animate={false}
      />
    );
  }
  return <TerminalStory />;
}
