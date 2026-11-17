"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export function Menu({
  label,
  trigger,
  children,
  className,
  panelClassName,
  triggerClassName,
  popup = "menu",
  fitViewport = false,
}: {
  label: string;
  trigger: ReactNode | ((open: boolean) => ReactNode);
  children: ReactNode;
  className?: string;
  panelClassName?: string;
  triggerClassName?: string;
  popup?: "menu" | "dialog";
  fitViewport?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [frame, setFrame] = useState<{ above: boolean; maxHeight: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !fitViewport) return;
    const button = buttonRef.current;
    const panel = panelRef.current;
    if (!button || !panel) return;

    function place() {
      if (!button || !panel) return;
      const buttonRect = button.getBoundingClientRect();
      const spaceBelow = window.innerHeight - buttonRect.bottom;
      const spaceAbove = buttonRect.top;
      const needed = Math.min(panel.scrollHeight, 280);
      const above = spaceBelow < needed && spaceAbove > spaceBelow;
      const maxHeight = Math.max(160, (above ? spaceAbove : spaceBelow) - 12);
      setFrame((current) =>
        current && current.above === above && current.maxHeight === maxHeight
          ? current
          : { above, maxHeight },
      );
    }

    place();
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
    };
  }, [open, fitViewport]);

  return (
    <div ref={rootRef} className={cx("relative", className)}>
      <button
        ref={buttonRef}
        type="button"
        className={cx(
          "inline-flex min-h-9 max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-md text-left text-text transition-colors duration-150 hover:bg-surface-muted active:bg-surface-muted",
          triggerClassName ?? "px-1.5",
        )}
        aria-expanded={open}
        aria-haspopup={popup}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        {typeof trigger === "function" ? trigger(open) : trigger}
      </button>
      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          role={popup}
          aria-label={label}
          className={cx(
            "absolute z-50 min-w-56 rounded-lg border border-border bg-surface shadow-md",
            fitViewport && (frame?.above ? "bottom-full mb-1 overflow-y-auto" : "top-full mt-1 overflow-y-auto"),
            panelClassName,
          )}
          style={fitViewport && frame ? { maxHeight: frame.maxHeight } : undefined}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
