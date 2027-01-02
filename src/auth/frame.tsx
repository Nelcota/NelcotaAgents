import { type ReactNode, ViewTransition } from "react";

type Pose = "reach" | "apart" | "shrug" | "limp";

// A mirrored pose needs one picture; the original pair has one for each side.
const pictures: Record<Pose, { left: string; right: string }> = {
  reach: { left: "hand-left", right: "hand-right" },
  apart: { left: "hand-left", right: "hand-right" },
  shrug: { left: "hand-shrug", right: "hand-shrug" },
  limp: { left: "hand-limp", right: "hand-limp" },
};

function Hand({ side, picture }: { side: "left" | "right"; picture: string }) {
  const path = `/${picture}`;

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

export function Frame({ pose = "reach", children }: { pose?: Pose; children: ReactNode }) {
  const { left, right } = pictures[pose];

  return (
    <main className="access">
      <div className="content">
        <div className="brand">
          Nelcota<span>Agents</span>
        </div>
        <div className="hands" data-pose={pose} aria-hidden="true">
          <Hand side="left" picture={left} />
          <Hand side="right" picture={right} />
        </div>
        <ViewTransition name="access-panel">{children}</ViewTransition>
      </div>
    </main>
  );
}
