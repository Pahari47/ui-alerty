import { NIGHT_LETTERS } from "./letter-paths";
import { LoopTransform } from "./motion";

const INK = {
  fill: "var(--brand)",
  fillOpacity: 0.06,
  stroke: "var(--brand)",
  strokeWidth: 4,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};

const THIN = {
  fill: "none",
  stroke: "var(--brand)",
  strokeWidth: 2.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function PagerBird({ play }: { play: boolean }) {
  const perch = NIGHT_LETTERS[4];
  return (
    <g id="night-pager-bird" className="ns-bird" transform={`translate(${perch.center} ${perch.top})`}>
      <path d="M-6 0 V-16 M-12 0 H-2" {...THIN} />
      <path d="M6 0 V-16 M2 0 H12" {...THIN} />
      <ellipse cx="2" cy="-32" rx="18" ry="13" {...INK} />
      <circle cx="16" cy="-42" r="9" {...INK} />
      <path d="M24 -44 L33 -40 L24 -36 Z" fill="var(--brand)" stroke="var(--brand)" strokeWidth={2} strokeLinejoin="round" />
      <circle cx="18" cy="-44" r="1.7" fill="var(--night-pupil)" stroke="none" />
      <g transform="translate(-8 -36)">
        <LoopTransform
          play={play}
          type="rotate"
          values="0; 0; -26; 10; -20; 6; 0; 0"
          keyTimes="0; 0.5; 0.55; 0.6; 0.66; 0.72; 0.8; 1"
        />
        <path d="M2 0 C-6 -6 -14 -2 -15 3" {...THIN} />
        <path d="M2 4 C-6 0 -13 2 -14 7" {...THIN} />
        <path d="M3 8 C-4 6 -10 8 -11 12" {...THIN} />
      </g>
      <circle cx="-6" cy="-30" r="3.4" fill="var(--danger)" stroke="none" />
    </g>
  );
}
