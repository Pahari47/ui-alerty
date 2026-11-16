"use client";

import { useEffect, useId, useRef } from "react";
import "./interactive-grid-background.css";

const TILE_WIDTH = 176;
const TILE_HEIGHT = 102;

function DiamondField({
  patternId,
  className,
}: {
  patternId: string;
  className: string;
}) {
  const top = TILE_HEIGHT / 2;
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <pattern
          id={patternId}
          width={TILE_WIDTH}
          height={TILE_HEIGHT}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M${TILE_WIDTH / 2} 0 L${TILE_WIDTH} ${top} L${TILE_WIDTH / 2} ${TILE_HEIGHT} L0 ${top} Z`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}

export function InteractiveGridBackground() {
  const rootRef = useRef<HTMLDivElement>(null);
  const rawId = useId().replace(/:/g, "");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const fineQuery = window.matchMedia("(pointer: fine)");
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let frame = 0;
    let tracking = false;
    let primed = false;
    let hasPointer = false;
    let clientX = 0;
    let clientY = 0;
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;

    const paint = () => {
      root.style.setProperty("--gx", `${currentX}px`);
      root.style.setProperty("--gy", `${currentY}px`);
    };

    const step = () => {
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      if (dx * dx + dy * dy < 0.2) {
        currentX = targetX;
        currentY = targetY;
        paint();
        frame = 0;
        return;
      }
      paint();
      frame = window.requestAnimationFrame(step);
    };

    const start = () => {
      if (frame === 0) frame = window.requestAnimationFrame(step);
    };

    const updateFromClient = () => {
      const rect = root.getBoundingClientRect();
      const inside =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;

      if (!inside) {
        root.style.setProperty("--grid-hot", "0");
        return;
      }

      targetX = clientX - rect.left;
      targetY = clientY - rect.top;
      if (!primed) {
        currentX = targetX;
        currentY = targetY;
        primed = true;
        paint();
      }
      root.style.setProperty("--grid-hot", "1");
      start();
    };

    const onPointerMove = (event: PointerEvent) => {
      clientX = event.clientX;
      clientY = event.clientY;
      hasPointer = true;
      updateFromClient();
    };

    const onScroll = () => {
      if (!hasPointer) return;
      updateFromClient();
    };

    const disable = () => {
      if (!tracking) return;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll, true);
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      tracking = false;
      root.style.setProperty("--grid-hot", "0");
    };

    const enable = () => {
      if (tracking) return;
      tracking = true;
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    };

    const sync = () => {
      if (fineQuery.matches && !reduceQuery.matches) enable();
      else disable();
    };

    sync();
    fineQuery.addEventListener("change", sync);
    reduceQuery.addEventListener("change", sync);

    return () => {
      fineQuery.removeEventListener("change", sync);
      reduceQuery.removeEventListener("change", sync);
      disable();
    };
  }, []);

  return (
    <div ref={rootRef} className="m-grid" data-marketing-grid aria-hidden="true">
      <DiamondField patternId={`${rawId}-base`} className="m-grid-field m-grid-base" />
      <DiamondField patternId={`${rawId}-hot`} className="m-grid-field m-grid-hot" />
      <div className="m-grid-wash" />
    </div>
  );
}
