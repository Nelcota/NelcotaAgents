import type { ReactNode } from "react";

export type Move =
  | "right"
  | "left"
  | "up"
  | "down"
  | "corner"
  | "corner-back"
  | "back"
  | "flip"
  | "lift"
  | "grow"
  | "blink"
  | "tick"
  | "turn"
  | "tilt"
  | "ring"
  | "write"
  | "snap"
  | "wave"
  | "draw"
  | "load";

// The silhouette stays still and becomes solid in the active navigation item.
export const body = { className: "glyph-surface", fill: "currentColor", fillOpacity: 0 };

type StitchProps = {
  x: number;
  y: number;
  height?: number;
  width?: number;
  turn?: number;
  move?: Move;
  // Beside the silhouette instead of on it, so the solid state must not cut it out.
  outside?: boolean;
};

// The stitch comes from the mascots' embroidered eyes: a solid pill about twice as tall as wide.
// Each icon has it where the drawing needs a mark, and it is the part that moves.
export function Stitch({
  x,
  y,
  height = 6,
  width = 3,
  turn = 0,
  move,
  outside = false,
}: StitchProps) {
  const pill = (
    <rect
      className={outside ? undefined : "glyph-inset"}
      data-move={turn === 0 ? move : undefined}
      x={x - width / 2}
      y={y - height / 2}
      width={width}
      height={height}
      rx={width / 2}
      fill="currentColor"
      stroke="none"
      transform={turn === 0 ? undefined : `rotate(${turn} ${x} ${y})`}
    />
  );

  return turn === 0 || move === undefined ? pill : <g data-move={move}>{pill}</g>;
}

export function icon(art: ReactNode, weight = 1.9) {
  return function Icon() {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="glyph"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        fill="none"
        stroke="currentColor"
        strokeWidth={weight}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {art}
      </svg>
    );
  };
}
