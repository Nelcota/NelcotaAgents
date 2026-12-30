import { type CSSProperties, useEffect, useRef, useState } from "react";

import type { CastLook } from "../design";
import { layoutOf } from "../layout";
import { castUrl, paintPicture } from "../paint";
import { confetti, type Part, scenes, thoughts } from "./parts";

const RESOLUTION = 260;
// The middle of the lens and the shape of the drawing, as shares of the magnifier's width.
const LENS = { x: 0.394, y: 0.417, tall: 1.105 };
const LENS_NUDGE = 1.4;
const TOOL_BASE = 95.5;

type Styled = CSSProperties & Partial<Record<`--${string}`, string>>;

function percent(value: number | undefined) {
  return value === undefined ? undefined : `${value}%`;
}

function Felt({ part }: { part: Part }) {
  const style: Styled = {
    left: percent(part.left),
    top: percent(part.top),
    width: percent(part.width),
    height: percent(part.height),
    rotate: part.turn === undefined ? undefined : `${part.turn}deg`,
    "--scene-delay": `${part.delay ?? 0}ms`,
  };

  return <i className={"scene-" + part.name} data-tone={part.tone ?? "accent"} style={style} />;
}

function Painted({ image, className }: { image: HTMLCanvasElement; className: string }) {
  const target = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = target.current?.getContext("2d");
    context?.clearRect(0, 0, image.width, image.height);
    context?.drawImage(image, 0, 0);
  }, [image]);

  return <canvas ref={target} className={className} width={image.width} height={image.height} />;
}

// Painted before the work starts, so the still tool changes into the scene without a gap.
export function useScenePictures({ tool, accent }: Pick<CastLook, "tool" | "accent">) {
  const [painted, setPainted] = useState<{ key: string; images: HTMLCanvasElement[] }>();
  const key = tool + accent;

  useEffect(() => {
    if (tool === "none") {
      return;
    }

    let active = true;
    Promise.all(
      scenes[tool].pictures.map(async ({ image, dye }) =>
        paintPicture(image, dye === "felt" ? accent : undefined, RESOLUTION),
      ),
    )
      .then((images) => {
        if (active) {
          setPainted({ key: tool + accent, images });
        }
      })
      .catch(() => {
        // The still tool remains visible when a picture cannot be loaded.
        if (active) {
          setPainted(undefined);
        }
      });

    return () => {
      active = false;
    };
  }, [tool, accent]);

  return painted?.key === key ? painted.images : undefined;
}

function lensTravel(look: CastLook, x: number, width: number): Styled {
  const { eyes } = layoutOf(look);
  const height = width * LENS.tall;
  const across = eyes.x + eyes.gap + LENS_NUDGE - (x - width / 2 + width * LENS.x);
  const up = eyes.y - (TOOL_BASE - height + width * LENS.y);

  return { "--lens-x": `${across}cqw`, "--lens-y": `${up}cqw` };
}

export function ToolScene({ look, images }: { look: CastLook; images: HTMLCanvasElement[] }) {
  const { tool } = layoutOf(look);
  if (tool === undefined || look.tool === "none") {
    return null;
  }

  const { width = tool.width, pictures, parts } = scenes[look.tool];
  const travel = look.tool === "magnifier" ? lensTravel(look, tool.x, width) : {};

  return (
    <span className="scene-prop" style={{ left: `${tool.x}%`, width: `${width}%`, ...travel }}>
      {pictures.map(({ name }, index) => {
        const image = images[index];

        return image === undefined ? null : (
          <Painted key={name} image={image} className={"scene-" + name} />
        );
      })}
      {parts.map((part, index) => (
        <Felt key={index} part={part} />
      ))}
    </span>
  );
}

export function Thoughts() {
  return (
    <>
      {thoughts.map((part) => (
        <Felt key={part.delay} part={part} />
      ))}
      <img className="scene-idea" src={castUrl("badge")} alt="" />
    </>
  );
}

function Seal({ accent }: { accent: string }) {
  const [image, setImage] = useState<HTMLCanvasElement>();

  useEffect(() => {
    let active = true;
    paintPicture("tick", accent, RESOLUTION)
      .then((painted) => {
        if (active) {
          setImage(painted);
        }
      })
      .catch(() => {
        // The jump and the smiling eyes already tell that it worked.
        if (active) {
          setImage(undefined);
        }
      });

    return () => {
      active = false;
    };
  }, [accent]);

  return image === undefined ? null : <Painted image={image} className="scene-seal" />;
}

export function Celebration({ accent }: { accent: string }) {
  return (
    <>
      <Seal accent={accent} />
      {confetti.map(({ tone, x, y, turn }) => {
        const style: Styled = {
          "--fly-x": `${x}cqw`,
          "--fly-y": `${y}cqw`,
          "--fly-turn": `${turn}deg`,
        };

        return <i key={turn} className="scene-confetti" data-tone={tone} style={style} />;
      })}
    </>
  );
}
