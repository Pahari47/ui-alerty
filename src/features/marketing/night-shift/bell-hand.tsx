import { LoopTransform, Rise } from "./motion";

const INK = {
  fill: "var(--brand)",
  fillOpacity: 0.06,
  stroke: "var(--brand)",
  strokeWidth: 4,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};

const LINE = {
  fill: "none",
  stroke: "var(--brand)",
  strokeWidth: 3.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Wrist is the local origin, in the gap to the right of the Y. The bell hangs just clear of the letter. */
const HAND = { x: 1384, y: 332 };

export function BellHand({ play, tucked }: { play: boolean; tucked: boolean }) {
  const sunk = tucked || play;
  return (
    <g id="night-bell-hand" transform={`translate(${HAND.x} ${HAND.y})`}>
      <g transform={sunk ? "translate(0 110)" : undefined}>
        <Rise play={play} from={110} begin="1.55s" dur="0.48s" />
        <g>
          <LoopTransform
            play={play}
            type="rotate"
            values="0; 0; -12; 10; -9; 7; -3; 0; 0"
            keyTimes="0; 0.5; 0.54; 0.58; 0.63; 0.68; 0.74; 0.8; 1"
          />
          <rect x="-11" y="16" width="22" height="110" rx="11" {...INK} />
          <rect x="-16" y="-14" width="34" height="32" rx="14" {...INK} />
          <path d="M-14 -8 C-26 -22 -40 -18 -38 -6" {...LINE} />
          <path d="M-6 -12 C-16 -28 -36 -26 -36 -12" {...LINE} />
          <path d="M4 -10 C-2 -24 -18 -26 -24 -14" {...LINE} />
          <path d="M14 -6 C8 -16 -2 -16 -6 -8" {...LINE} />
          <g transform="translate(-46 2)">
            <path d="M16 -8 V-28" {...LINE} />
            <path d="M9 -28 H23" {...LINE} />
            <path d="M2 16 C2 4 6 -8 16 -14 C26 -8 30 4 30 16 C22 22 10 22 2 16 Z" {...INK} />
            <path d="M4 12 H28" {...LINE} />
            <circle cx="16" cy="8" r="3.2" fill="var(--brand)" stroke="none" />
          </g>
          <ellipse className="ns-bell-ring ns-fx" cx="-30" cy="20" rx="20" ry="7" />
          <ellipse className="ns-bell-ring ns-bell-ring-b ns-fx" cx="-30" cy="20" rx="34" ry="12" />
        </g>
      </g>
    </g>
  );
}
