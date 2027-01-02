import { type ReactNode, ViewTransition } from "react";

function Hand({ side }: { side: "left" | "right" }) {
  const path = `/hand-${side}`;

  return (
    <img
      className={`hand hand-${side}`}
      src={`${path}.webp`}
      srcSet={`${path}-640.webp 640w, ${path}.webp 1254w`}
      sizes="(max-width: 800px) 52vw, calc(50vw - 172px)"
      width={1254}
      height={1254}
      alt=""
      fetchPriority="high"
    />
  );
}

// The mark is drawn here in two pieces, so each one can turn into its place.
function Mark() {
  return (
    <svg className="mark" viewBox="0 0 640 640" aria-hidden="true">
      <g>
        <path
          className="mark-top"
          d="M32 152A120 120 0 0 1 152 32L459.03 32A12 12 0 0 1 467.51 35.51L549.76 117.76A6 6 0 0 1 549.76 126.24L448.79 227.21A30 30 0 0 1 427.57 236L254 236A18 18 0 0 0 236 254L236 339.03A12 12 0 0 1 232.49 347.51L141.76 438.24A6 6 0 0 1 137.51 440L32 440Z"
        />
        <path
          className="mark-bottom"
          d="M608 488A120 120 0 0 1 488 608L180.97 608A12 12 0 0 1 172.49 604.49L90.24 522.24A6 6 0 0 1 90.24 513.76L191.21 412.79A30 30 0 0 1 212.43 404L386 404A18 18 0 0 0 404 386L404 300.97A12 12 0 0 1 407.51 292.49L498.24 201.76A6 6 0 0 1 502.49 200L608 200Z"
        />
      </g>
    </svg>
  );
}

type FrameProps = { children: ReactNode; withHands?: boolean };

export function Frame({ children, withHands = true }: FrameProps) {
  return (
    <main className="access">
      <div className="content">
        <div className="brand">
          <Mark />
          <div className="brand-name">
            <div>
              Nelcota <span>Agents</span>
            </div>
          </div>
        </div>
        {withHands && (
          <div className="hands" aria-hidden="true">
            <Hand side="left" />
            <Hand side="right" />
          </div>
        )}
        <ViewTransition name="access-panel">{children}</ViewTransition>
      </div>
    </main>
  );
}
