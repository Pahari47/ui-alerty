import type { CSSProperties } from "react";
import { NIGHT_LETTERS, NIGHT_VIEW } from "./letter-paths";
import { LoopTransform } from "./motion";

const OUTLINE = {
  fill: "var(--brand)",
  fillOpacity: 0.06,
  stroke: "var(--brand)",
  strokeWidth: 4.5,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};

function bobTimes(index: number) {
  const shift = index * 0.012;
  return `0; ${(0.06 + shift).toFixed(3)}; ${(0.13 + shift).toFixed(3)}; ${(0.21 + shift).toFixed(3)}; 0.3; 1`;
}

function hopTimes(center: number) {
  const at = 0.3 + (center / NIGHT_VIEW.width) * 0.2;
  return `0; ${(at - 0.018).toFixed(3)}; ${at.toFixed(3)}; ${(at + 0.02).toFixed(3)}; 1`;
}

export function Letters({
  filterId,
  lengths,
  play,
}: {
  filterId: string;
  lengths: number[] | null;
  play: boolean;
}) {
  return (
    <g id="night-letters">
      {NIGHT_LETTERS.map((letter, index) => {
        const style = {
          "--i": index,
          "--len": lengths?.[index],
        } as CSSProperties;
        return (
          <g key={letter.char}>
            <LoopTransform
              play={play}
              type="translate"
              values="0 0; 0 0; 0 -9; 0 0; 0 0"
              keyTimes={hopTimes(letter.center)}
            />
            <g>
              <LoopTransform
                play={play}
                type="translate"
                values="0 0; 0 -3; 0 0; 0 -2.5; 0 0; 0 0"
                keyTimes={bobTimes(index)}
              />
              <g filter={`url(#${filterId})`} transform={`translate(${letter.x} ${NIGHT_VIEW.groundY})`}>
                <path d={letter.d} fill="var(--bg)" />
                <path
                  className={letter.char === "E" ? "ns-stroke ns-e ns-fx" : "ns-stroke"}
                  d={letter.d}
                  style={style}
                  data-night-stroke=""
                  {...OUTLINE}
                />
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
}
