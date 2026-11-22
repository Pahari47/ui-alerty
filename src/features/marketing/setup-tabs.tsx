"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cx } from "@/components/ui/cx";
import "./setup-tabs.css";

const HOLD_MS = 3200;
const SLIDE_MS = 520;

export function SetupTabs({
  snippets,
}: {
  snippets: { id: string; label: string; code: string }[];
}) {
  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [bar, setBar] = useState({ left: 0, width: 0 });
  const listRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const paused = useRef(false);
  const current = snippets[active] ?? snippets[0];
  const outgoing = leaving === null ? null : snippets[leaving];

  function goTo(next: number) {
    const index = (next + snippets.length) % snippets.length;
    const from = activeRef.current;
    if (from === index) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) setLeaving(from);
    activeRef.current = index;
    setActive(index);
  }

  useEffect(() => {
    if (leaving === null) return;
    const timer = window.setTimeout(() => setLeaving(null), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving, active]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (paused.current) return;
      goTo(activeRef.current + 1);
    }, HOLD_MS);
    return () => window.clearInterval(timer);
  }, [snippets.length]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = () => {
      const tab = list.querySelector<HTMLElement>(`[data-index="${active}"]`);
      if (!tab) return;
      setBar({ left: tab.offsetLeft, width: tab.offsetWidth });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [active, snippets.length]);

  function selectTab(index: number) {
    const next = (index + snippets.length) % snippets.length;
    goTo(next);
    document.getElementById(`setup-tab-${snippets[next].id}`)?.focus();
  }

  return (
    <div
      className="mx-auto w-full min-w-0 max-w-xl"
      onMouseEnter={() => {
        paused.current = true;
      }}
      onMouseLeave={() => {
        paused.current = false;
      }}
      onFocus={() => {
        paused.current = true;
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) paused.current = false;
      }}
    >
      <div
        ref={listRef}
        role="tablist"
        aria-label="Ping commands"
        className="relative flex overflow-x-auto border-b border-border sm:overflow-visible"
      >
        {snippets.map((snippet, index) => {
          const selected = index === active;
          return (
            <button
              key={snippet.id}
              type="button"
              role="tab"
              data-index={index}
              id={`setup-tab-${snippet.id}`}
              aria-selected={selected}
              aria-controls="setup-snippet"
              tabIndex={selected ? 0 : -1}
              className={cx(
                "min-h-11 shrink-0 px-3 text-center text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-9 sm:flex-1 sm:px-1",
                selected ? "text-text" : "text-text-muted hover:text-text",
              )}
              onClick={() => goTo(index)}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") {
                  event.preventDefault();
                  selectTab(index + 1);
                } else if (event.key === "ArrowLeft") {
                  event.preventDefault();
                  selectTab(index - 1);
                }
              }}
            >
              {snippet.label}
            </button>
          );
        })}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-0.5 bg-accent transition-[transform,width] duration-500 ease-out motion-reduce:transition-none"
          style={{ width: bar.width, transform: `translateX(${bar.left}px)` }}
        />
      </div>
      <div
        id="setup-snippet"
        role="tabpanel"
        aria-labelledby={current ? `setup-tab-${current.id}` : undefined}
        className="relative mt-3 h-32 overflow-hidden rounded-lg border border-docs-code-border bg-docs-code-bg text-docs-code-text"
      >
        {outgoing ? (
          <pre className="snippet-leave absolute inset-0 overflow-hidden bg-docs-code-bg px-3 py-2 font-mono text-[13px] leading-5 whitespace-pre-wrap">
            <code>{outgoing.code}</code>
          </pre>
        ) : null}
        {current ? (
          <pre
            key={current.id}
            className="snippet-enter absolute inset-0 overflow-hidden bg-docs-code-bg px-3 py-2 font-mono text-[13px] leading-5 whitespace-pre-wrap"
          >
            <code>{current.code}</code>
          </pre>
        ) : null}
      </div>
    </div>
  );
}
