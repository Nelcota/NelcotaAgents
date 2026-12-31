import { type CSSProperties, useEffect, useRef, useState } from "react";

import type { CastLook } from "./design";
import { layoutOf } from "./layout";
import type { Mood } from "./mood";
import { castUrl, darkEyes, type Layers, paintLayers } from "./paint";
import { Celebration, Thoughts, ToolScene, useScenePictures } from "./scenes/scene";
import { useGaze } from "./use-gaze";

const RESOLUTION = 640;
const sides = ["left", "right"] as const;

function useLayers(look: CastLook) {
  const [layers, setLayers] = useState<Layers>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    paintLayers(look, RESOLUTION)
      .then((painted) => {
        if (active) {
          setLayers(painted);
          setFailed(false);
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      });

    return () => {
      active = false;
    };
  }, [look]);

  return { layers, failed };
}

function Layer({ image, className }: { image: HTMLCanvasElement | undefined; className: string }) {
  const target = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = target.current;
    if (canvas === null || image === undefined) {
      return;
    }

    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext("2d")?.drawImage(image, 0, 0);
  }, [image]);

  return <canvas ref={target} className={className} width={RESOLUTION} height={RESOLUTION} />;
}

function Eyes({ look, active }: { look: CastLook; active: boolean }) {
  const pair = useRef<HTMLSpanElement>(null);
  const { eyes } = layoutOf(look);
  const tone = darkEyes(look.fur) ? "-dark" : "";
  useGaze(pair, active);

  return (
    <span ref={pair} className="cast-eyes">
      {sides.map((side) => (
        <span
          key={side}
          className="cast-eye"
          data-side={side}
          style={{
            left: `${eyes.x + (side === "left" ? -eyes.gap : eyes.gap)}%`,
            top: `${eyes.y}%`,
            width: `${eyes.width}%`,
            height: `${eyes.height}%`,
          }}
        >
          <span className="cast-shape">
            <img className="cast-pill" src={castUrl("eye-pill" + tone)} alt="" />
            <img className="cast-arch" src={castUrl("eye-arch" + tone)} alt="" />
            <img className="cast-bar" src={castUrl("eye-bar" + tone)} alt="" />
          </span>
        </span>
      ))}
    </span>
  );
}

function Effect({ mood, accent }: { mood: Mood; accent: string }) {
  switch (mood) {
    case "done":
      return <Celebration accent={accent} />;

    case "failed":
      return <img className="cast-yarn" src={castUrl("yarn")} alt="" />;

    case "paused":
      return <img className="cast-sleep" src={castUrl("zz")} alt="" />;

    case "tired":
      return <img className="cast-battery" src={castUrl("battery")} alt="" />;

    default:
      return null;
  }
}

type HeldProps = {
  look: CastLook;
  working: boolean;
  pictures: HTMLCanvasElement[] | undefined;
  still: HTMLCanvasElement | undefined;
};

function Held({ look, working, pictures, still }: HeldProps) {
  if (!working) {
    return <Layer image={still} className="cast-layer" />;
  }

  return pictures === undefined ? <Thoughts /> : <ToolScene look={look} images={pictures} />;
}

export function Actor({ look, mood }: { look: CastLook; mood: Mood }) {
  const { layers, failed } = useLayers(look);
  const pictures = useScenePictures(look);
  const { center, tool } = layoutOf(look);
  const scene = mood === "working" && (tool === undefined || pictures !== undefined);
  const style: CSSProperties & Record<"--cast-center" | "--accent-dye", string> = {
    "--cast-center": `${center}%`,
    "--accent-dye": look.accent,
  };

  if (failed) {
    return <img className="mascot" src={castUrl(look.body)} alt="" />;
  }

  return (
    <span
      className="cast-actor"
      data-mood={mood}
      data-body={look.body}
      data-scene={scene ? look.tool : undefined}
      data-ready={layers !== undefined}
      style={style}
    >
      <Layer image={layers?.ground} className="cast-ground" />
      <span className="cast-pose">
        <span className="cast-act">
          <span className="cast-breath">
            <Layer image={layers?.body} className="cast-layer" />
            <Eyes look={look} active={mood === "idle"} />
            <Layer image={layers?.rims} className="cast-layer" />
          </span>
        </span>
      </span>
      <Held look={look} working={scene} pictures={pictures} still={layers?.tool} />
      <Effect mood={mood} accent={look.accent} />
    </span>
  );
}
