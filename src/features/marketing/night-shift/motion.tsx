/** SVG transform animations in user units so the scene scales with the viewBox. */

export function Rise({
  play,
  from,
  begin,
  dur,
}: {
  play: boolean;
  from: number;
  begin: string;
  dur: string;
}) {
  if (!play) return null;
  return (
    <animateTransform
      attributeName="transform"
      type="translate"
      from={`0 ${from}`}
      to="0 0"
      dur={dur}
      begin="indefinite"
      data-delay={begin.replace("s", "")}
      fill="freeze"
    />
  );
}

export function LoopTransform({
  play,
  type,
  values,
  keyTimes,
  begin = "2.3s",
  dur = "10s",
}: {
  play: boolean;
  type: "translate" | "rotate" | "scale";
  values: string;
  keyTimes: string;
  begin?: string;
  dur?: string;
}) {
  if (!play) return null;
  return (
    <animateTransform
      attributeName="transform"
      type={type}
      values={values}
      keyTimes={keyTimes}
      dur={dur}
      begin="indefinite"
      data-delay={begin.replace("s", "")}
      repeatCount="indefinite"
    />
  );
}

export function Spin({
  play,
  cx,
  cy,
  dur = "8s",
}: {
  play: boolean;
  cx: number;
  cy: number;
  dur?: string;
}) {
  if (!play) return null;
  return (
    <animateTransform
      attributeName="transform"
      type="rotate"
      from={`0 ${cx} ${cy}`}
      to={`360 ${cx} ${cy}`}
      dur={dur}
      begin="indefinite"
      data-delay="0"
      repeatCount="indefinite"
    />
  );
}
