"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { BellHand } from "./bell-hand";
import { BLIP_ANCHOR, BLIP_EYE_Y, NightBlip } from "./blip";
import { GroundLine } from "./ground-line";
import { Letters } from "./letters";
import { NIGHT_VIEW } from "./letter-paths";
import { PagerBird } from "./pager-bird";
import { Radar } from "./radar";
import { StatusPill } from "./status-pill";
import "./night-shift.css";

const DESKTOP_VIEW = `0 0 ${NIGHT_VIEW.width} ${NIGHT_VIEW.height}`;
const MOBILE_VIEW = "0 108 1440 412";
const SWEEP_MS = 8000;

export function NightShiftFooterArt() {
  const uid = useId().replace(/:/g, "");
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [motion, setMotion] = useState(false);
  const [lengths, setLengths] = useState<number[] | null>(null);
  const [compact, setCompact] = useState(false);
  const [seen, setSeen] = useState(false);
  const [inView, setInView] = useState(false);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduceMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compactMedia = window.matchMedia("(max-width: 639px)");

    const measure = () => {
      setCompact(compactMedia.matches);
      if (reduceMedia.matches) {
        setMotion(false);
        setLengths(null);
        return;
      }
      const strokes = [...root.querySelectorAll<SVGPathElement>("[data-night-stroke]")];
      setLengths(strokes.map((node) => Math.ceil(node.getTotalLength())));
      setMotion(true);
    };

    measure();
    reduceMedia.addEventListener("change", measure);
    compactMedia.addEventListener("change", measure);
    return () => {
      reduceMedia.removeEventListener("change", measure);
      compactMedia.removeEventListener("change", measure);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.2 },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  const play = motion && seen;
  const paused = play && !inView;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !play) return;
    for (const node of svg.querySelectorAll<SVGAnimateTransformElement>("animateTransform")) {
      if (node.dataset.started === "1") continue;
      const delay = Number.parseFloat(node.dataset.delay ?? "0");
      // beginElementAt's offset is seconds from now, not a document timestamp.
      node.beginElementAt(Number.isFinite(delay) ? delay : 0);
      node.dataset.started = "1";
    }
    if (paused) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }, [play, paused]);

  useEffect(() => {
    if (!play || paused) return;
    const noise = rootRef.current?.querySelector("feTurbulence");
    if (!noise) return;
    const timer = window.setInterval(() => {
      noise.setAttribute("seed", String(Math.floor(Math.random() * 1000)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [play, paused]);

  useEffect(() => {
    if (!play || paused) return;
    const svg = svgRef.current;
    const root = rootRef.current;
    if (!svg || !root) return;
    const pupils = [...root.querySelectorAll<SVGGElement>("[data-night-pupil]")];
    const eye = { x: BLIP_ANCHOR.x, y: BLIP_ANCHOR.y + BLIP_EYE_Y };
    let pointer = { x: 0, y: 0, hot: false };
    const current = { x: 0, y: 0 };
    let elapsed = 0;
    let last = performance.now();
    let frame = 0;
    let idleTimer = 0;

    const onMove = (event: PointerEvent) => {
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const local = point.matrixTransform(matrix.inverse());
      const dx = local.x - eye.x;
      const dy = local.y - eye.y;
      const dist = Math.hypot(dx, dy) || 1;
      const maxUnits = 4 / Math.abs(matrix.a || 1);
      const scale = Math.min(maxUnits, dist) / dist;
      pointer = { x: dx * scale, y: dy * scale, hot: true };
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        pointer.hot = false;
      }, 800);
    };

    const tick = (now: number) => {
      elapsed += Math.min(48, now - last);
      last = now;
      const matrix = svg.getScreenCTM();
      const unit = 1 / Math.abs(matrix?.a || 1);
      const theta = -Math.PI / 2 + (elapsed / SWEEP_MS) * Math.PI * 2;
      const drift = { x: Math.cos(theta) * 2.4 * unit, y: Math.sin(theta) * 1.6 * unit };
      const target = pointer.hot ? pointer : drift;
      current.x += (target.x - current.x) * 0.18;
      current.y += (target.y - current.y) * 0.18;
      const transform = `translate(${current.x.toFixed(2)} ${current.y.toFixed(2)})`;
      for (const pupil of pupils) pupil.setAttribute("transform", transform);
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(idleTimer);
      window.removeEventListener("pointermove", onMove);
      for (const pupil of pupils) pupil.removeAttribute("transform");
    };
  }, [play, paused]);

  const className = [
    "ns",
    motion && lengths ? "ns-motion" : "",
    seen ? "ns-in" : "",
    paused ? "ns-paused" : "",
    compact ? "ns-compact" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div ref={rootRef} className={className}>
      <svg
        ref={svgRef}
        viewBox={compact ? MOBILE_VIEW : DESKTOP_VIEW}
        width="100%"
        height="auto"
        preserveAspectRatio="xMidYMax meet"
        aria-hidden="true"
        className="block w-full"
      >
        <defs>
          <filter id={`${uid}-wobble`} x="-6%" y="-6%" width="112%" height="112%">
            <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={2} seed={4} result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale={3} />
          </filter>
        </defs>
        <Radar play={play} />
        <NightBlip play={play} tucked={motion && !seen} />
        <Letters filterId={`${uid}-wobble`} lengths={lengths} play={play} />
        <PagerBird play={play} />
        <BellHand play={play} tucked={motion && !seen} />
        <GroundLine play={play} />
        <StatusPill />
      </svg>
    </div>
  );
}
