import type { CSSProperties } from "react";
import { NIGHT_LETTERS, NIGHT_VIEW } from "./letter-paths";
import { LoopTransform } from "./motion";

const LINE = {
  fill: "none",
  stroke: "var(--brand)",
  strokeWidth: 3,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function jagged(left: number, right: number) {
  const width = right - left;
  const x = (t: number) => round(left + width * t);
  return [
    `M${left} 400`,
    `L${x(0.12)} 400`,
    `L${x(0.22)} 386`,
    `L${x(0.34)} 416`,
    `L${x(0.46)} 372`,
    `L${x(0.58)} 420`,
    `L${x(0.7)} 384`,
    `L${x(0.82)} 410`,
    `L${x(0.92)} 396`,
    `L${right} 400`,
  ].join(" ");
}

function round(value: number) {
  return Math.round(value);
}

export function GroundLine({ play }: { play: boolean }) {
  const incident = NIGHT_LETTERS[2];
  const cutL = Math.round(incident.x + 6);
  const cutR = Math.round(incident.x + incident.width - 4);
  const ticks = [];
  for (let x = 36; x < NIGHT_VIEW.width; x += 52) ticks.push(x);

  return (
    <g id="night-ground">
      <rect x="0" y={NIGHT_VIEW.groundY} width={NIGHT_VIEW.width} height="120" fill="var(--bg)" />
      <path d={`M0 400 H${cutL}`} {...LINE} />
      <path className="ns-ground-live ns-fx" d={`M${cutL} 400 H${cutR}`} {...LINE} />
      <path className="ns-ground-jag ns-fx" d={jagged(cutL, cutR)} {...LINE} />
      <path d={`M${cutR} 400 H${NIGHT_VIEW.width}`} {...LINE} />
      {ticks.map((x) => (
        <path key={x} d={`M${x} 396 V404`} {...LINE} strokeWidth={2} />
      ))}
      {NIGHT_LETTERS.map((letter, index) => (
        <g key={letter.char} transform={`translate(${letter.center} 400)`} style={{ "--i": index } as CSSProperties}>
          <ellipse className="ns-ping ns-fx" rx="22" ry="6.5" />
          <ellipse className="ns-ping ns-ping-b ns-fx" rx="40" ry="11" />
        </g>
      ))}
      <g className="ns-spike ns-fx">
        <LoopTransform
          play={play}
          type="translate"
          values="-70 0; -70 0; 1500 0; 1500 0"
          keyTimes="0; 0.3; 0.5; 1"
        />
        <path d="M-26 400 H-12 L-3 376 L9 410 L18 400 H32" {...LINE} />
      </g>
    </g>
  );
}
