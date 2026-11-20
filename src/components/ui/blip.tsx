import { useId } from "react";
import { cx } from "@/components/ui/cx";
import "./blip.css";

export type BlipMood = "bored" | "flatlined" | "perked";

/** Soft bean, 116 wide and 76 tall, widest through the lower belly. */
const BLOB =
  "M120 42C148 42 178 64 178 88C178 108 150 118 120 118C90 118 62 108 62 88C62 64 92 42 120 42Z";

/** Dome lid, flat bottom. Covers the top of the sclera and lets the pupil peek. */
const LID_LEFT = "M84 63C84 55.27 90.27 49 98 49C105.73 49 112 55.27 112 63Z";
const LID_RIGHT = "M128 63C128 55.27 134.27 49 142 49C149.73 49 156 55.27 156 63Z";

/**
 * Three parallel ticks just outside the top-right of the head.
 * Each is narrow at the end nearest the head and wider at the outer end.
 * Inner, then middle, then outer — thin to thick.
 */
const MARK_INNER =
  "M160.69 45.20 L173.02 34.57 A0.79 0.79 0 0 0 171.98 33.43 L160.31 44.80 A0.30 0.30 0 0 0 160.69 45.20 Z";
const MARK_MIDDLE =
  "M158.12 37.38 L170.78 27.10 A1.37 1.37 0 0 0 168.96 25.11 L157.62 36.82 A0.39 0.39 0 0 0 158.12 37.38 Z";
const MARK_OUTER =
  "M155.58 29.57 L168.64 19.73 A2.10 2.10 0 0 0 165.84 16.67 L154.90 28.83 A0.52 0.52 0 0 0 155.58 29.57 Z";

function Face() {
  return (
    <g>
      <g className="blip-eyes-bored">
        <ellipse className="blip-sclera" cx="98" cy="60" rx="12" ry="8.5" />
        <ellipse className="blip-sclera" cx="142" cy="60" rx="12" ry="8.5" />
        <circle className="blip-pupil" cx="98" cy="64" r="3.5" />
        <circle className="blip-pupil" cx="142" cy="64" r="3.5" />
        <circle className="blip-catch" cx="96.8" cy="64.2" r="1" />
        <circle className="blip-catch" cx="140.8" cy="64.2" r="1" />
        <path className="blip-lid" d={LID_LEFT} />
        <path className="blip-lid" d={LID_RIGHT} />
      </g>
      <g className="blip-eyes-perked">
        <circle className="blip-eye" cx="98" cy="60" r="8.5" />
        <circle className="blip-eye" cx="142" cy="60" r="8.5" />
        <circle className="blip-pupil" cx="98" cy="60" r="3.5" />
        <circle className="blip-pupil" cx="142" cy="60" r="3.5" />
        <circle className="blip-catch" cx="96.6" cy="58.6" r="1.1" />
        <circle className="blip-catch" cx="140.6" cy="58.6" r="1.1" />
      </g>
      <g className="blip-x">
        <path d="M93 55L103 65" />
        <path d="M103 55L93 65" />
        <path d="M137 55L147 65" />
        <path d="M147 55L137 65" />
      </g>
      <path className="blip-mouth blip-mouth-flat" d="M112 78H128" />
      <path className="blip-mouth blip-mouth-smile" d="M111 79Q120 74 129 79" />
    </g>
  );
}

function Marks() {
  return (
    <g className="blip-marks">
      <path className="blip-mark blip-mark-1" d={MARK_INNER} />
      <path className="blip-mark blip-mark-2" d={MARK_MIDDLE} />
      <path className="blip-mark blip-mark-3" d={MARK_OUTER} />
    </g>
  );
}

export function Blip({ mood = "bored", className }: { mood?: BlipMood; className?: string }) {
  const clip = `blip${useId().replace(/[^a-zA-Z0-9]/g, "")}-clip`;

  return (
    <svg
      className={cx("blip", `blip-${mood}`, className)}
      viewBox="54 14 132 110"
      width="168"
      height="140"
      fill="none"
      overflow="visible"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clip} clipPathUnits="userSpaceOnUse">
          <path d={BLOB} />
        </clipPath>
      </defs>
      <path className="blip-body" d={BLOB} />
      <g clipPath={`url(#${clip})`}>
        <ellipse className="blip-sheen" cx="96" cy="54" rx="32" ry="14" />
        <ellipse className="blip-shade" cx="120" cy="110" rx="44" ry="12" />
      </g>
      <Face />
      <Marks />
    </svg>
  );
}
