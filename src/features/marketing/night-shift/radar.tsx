import { Spin } from "./motion";

export const RADAR = { cx: 720, cy: 318 };

const RINGS = [150, 220, 292];
const SWEEP_R = 292;

function point(angle: number) {
  return [
    (RADAR.cx + Math.cos(angle) * SWEEP_R).toFixed(1),
    (RADAR.cy + Math.sin(angle) * SWEEP_R).toFixed(1),
  ];
}

const SLICES = Array.from({ length: 8 }, (_, index) => {
  const span = 0.78;
  const lead = -Math.PI / 2;
  const start = lead - span + (span / 8) * index;
  const end = start + span / 8 + 0.012;
  const [x0, y0] = point(start);
  const [x1, y1] = point(end);
  return {
    d: `M${RADAR.cx} ${RADAR.cy}L${x0} ${y0}A${SWEEP_R} ${SWEEP_R} 0 0 1 ${x1} ${y1}Z`,
    opacity: Number((0.012 + index * 0.0126).toFixed(3)),
  };
});

export function Radar({ play }: { play: boolean }) {
  return (
    <g id="night-radar" className="ns-radar-slot">
      <g>
        <Spin play={play} cx={RADAR.cx} cy={RADAR.cy} />
        {RINGS.map((radius) => (
          <circle
            key={radius}
            cx={RADAR.cx}
            cy={RADAR.cy}
            r={radius}
            fill="none"
            stroke="var(--brand)"
            strokeWidth={1.25}
            strokeOpacity={0.08}
          />
        ))}
        {SLICES.map((slice) => (
          <path key={slice.d} d={slice.d} fill="var(--brand)" fillOpacity={slice.opacity} stroke="none" />
        ))}
      </g>
    </g>
  );
}
