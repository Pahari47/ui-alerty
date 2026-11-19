import { LoopTransform, Rise } from "./motion";

/** Face origin sits just above the A so the eyes and mouth clear the stroke and the chin tucks behind. */
export const BLIP_ANCHOR = { x: 218.2, y: 196 };
export const BLIP_EYE_Y = -20;

const FACE = {
  fill: "var(--night-blip)",
  stroke: "var(--brand)",
  strokeWidth: 4.5,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};

export function NightBlip({ play, tucked }: { play: boolean; tucked: boolean }) {
  const sunk = tucked || play;
  return (
    <g id="night-blip" transform={`translate(${BLIP_ANCHOR.x} ${BLIP_ANCHOR.y})`}>
      <g transform={sunk ? "translate(0 36)" : undefined}>
        <Rise play={play} from={36} begin="1.35s" dur="0.7s" />
        <path
          d="M0 -44C30 -46 54 -32 54 -6C54 14 36 30 16 32C4 33 -4 33 -16 32C-36 30 -54 14 -54 -6C-54 -32 -30 -46 0 -44Z"
          {...FACE}
        />
        <Eye cx={-22} play={play} />
        <Eye cx={22} play={play} />
        <path d="M-10 -8H10" fill="none" stroke="var(--night-pupil)" strokeWidth={2.5} strokeLinecap="round" />
      </g>
    </g>
  );
}

function Eye({ cx, play }: { cx: number; play: boolean }) {
  return (
    <g transform={`translate(${cx} ${BLIP_EYE_Y})`}>
      <g transform="scale(1 0.78)">
        <LoopTransform
          play={play}
          type="scale"
          values="1 0.78; 1 0.78; 1 1.05; 1 1.05; 1 0.78; 1 0.78"
          keyTimes="0; 0.48; 0.56; 0.74; 0.82; 1"
        />
        <ellipse cx="0" cy="0" rx="12" ry="8" fill="var(--night-sclera)" />
      </g>
      <g data-night-pupil="">
        <circle cx="0" cy="3.2" r="2.6" fill="var(--night-pupil)" />
      </g>
      <g>
        <LoopTransform
          play={play}
          type="translate"
          values="0 0; 0 0; 0 -7; 0 -7; 0 0; 0 0"
          keyTimes="0; 0.48; 0.56; 0.74; 0.82; 1"
        />
        <g>
          <LoopTransform
            play={play}
            type="translate"
            values="0 0; 0 0; 0 10; 0 0; 0 0"
            keyTimes="0; 0.88; 0.93; 0.98; 1"
            begin="0.2s"
            dur="4.6s"
          />
          <path d="M-13 1H13C13 -12 -13 -12 -13 1Z" fill="var(--night-blip)" />
          <path d="M-12 1H12" fill="none" stroke="var(--brand)" strokeWidth={2.5} strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}
