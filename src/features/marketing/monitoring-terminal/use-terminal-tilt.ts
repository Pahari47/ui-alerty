"use client";

import { useEffect, type RefObject } from "react";
import { useMotionValue, useSpring } from "framer-motion";

const MAX_TILT = 6;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function useTerminalTilt(rootRef: RefObject<HTMLDivElement | null>) {
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const springX = useSpring(rotateX, { stiffness: 150, damping: 18, mass: 0.55 });
  const springY = useSpring(rotateY, { stiffness: 150, damping: 18, mass: 0.55 });
  const lagX = useSpring(rotateX, { stiffness: 62, damping: 16, mass: 0.9 });
  const lagY = useSpring(rotateY, { stiffness: 62, damping: 16, mass: 0.9 });

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;

    const latest = { rx: 0, ry: 0, lx: 0, ly: 0 };
    const write = () => {
      node.style.setProperty("--rx", `${latest.rx}deg`);
      node.style.setProperty("--ry", `${latest.ry}deg`);
      node.style.setProperty("--lx", `${latest.lx}deg`);
      node.style.setProperty("--ly", `${latest.ly}deg`);
    };

    const unsubs = [
      springX.on("change", (value) => {
        latest.rx = value;
        write();
      }),
      springY.on("change", (value) => {
        latest.ry = value;
        write();
      }),
      lagX.on("change", (value) => {
        latest.lx = value;
        write();
      }),
      lagY.on("change", (value) => {
        latest.ly = value;
        write();
      }),
    ];

    const fineQuery = window.matchMedia("(pointer: fine)");
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let attached = false;

    const rest = () => {
      rotateX.set(0);
      rotateY.set(0);
    };

    const onMove = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      rotateY.set(clamp(px * MAX_TILT * 2, -MAX_TILT, MAX_TILT));
      rotateX.set(clamp(-py * MAX_TILT * 2, -MAX_TILT, MAX_TILT));
    };

    const onLeave = () => rest();

    const detach = () => {
      if (!attached) return;
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
      attached = false;
      rest();
    };

    const attach = () => {
      if (attached) return;
      attached = true;
      node.addEventListener("pointermove", onMove);
      node.addEventListener("pointerleave", onLeave);
    };

    const sync = () => {
      if (fineQuery.matches && !reduceQuery.matches) attach();
      else detach();
    };

    sync();
    fineQuery.addEventListener("change", sync);
    reduceQuery.addEventListener("change", sync);

    return () => {
      fineQuery.removeEventListener("change", sync);
      reduceQuery.removeEventListener("change", sync);
      detach();
      for (const unsub of unsubs) unsub();
    };
  }, [lagX, lagY, rootRef, rotateX, rotateY, springX, springY]);
}
