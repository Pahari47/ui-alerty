import { useId } from "react";
import "./interactive-grid-background.css";

const TILE_WIDTH = 176;
const TILE_HEIGHT = 102;

function DiamondField({
  patternId,
  className,
}: {
  patternId: string;
  className: string;
}) {
  const top = TILE_HEIGHT / 2;
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <pattern
          id={patternId}
          width={TILE_WIDTH}
          height={TILE_HEIGHT}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M${TILE_WIDTH / 2} 0 L${TILE_WIDTH} ${top} L${TILE_WIDTH / 2} ${TILE_HEIGHT} L0 ${top} Z`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}

export function InteractiveGridBackground() {
  const rawId = useId().replace(/:/g, "");

  return (
    <div className="m-grid" data-marketing-grid aria-hidden="true">
      <DiamondField patternId={`${rawId}-base`} className="m-grid-field m-grid-base" />
    </div>
  );
}
