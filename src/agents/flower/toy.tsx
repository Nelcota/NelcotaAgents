import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import type { Flower } from "./design";
import { imageUrl, renderFlower } from "./render";

export function Mascot({ look, resolution }: { look: Flower; resolution?: number }) {
  const preview = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = preview.current;
    if (canvas === null) {
      return;
    }

    let active = true;
    const size = resolution ?? Math.max(96, Math.min(640, Math.ceil(canvas.clientWidth * 2)));
    renderFlower(look, size)
      .then((result) => {
        if (active) {
          canvas.width = size;
          canvas.height = size;
          canvas.getContext("2d")?.drawImage(result, 0, 0);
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
  }, [look, resolution]);

  return (
    <>
      <canvas
        ref={preview}
        className="mascot"
        width="320"
        height="320"
        aria-hidden="true"
        hidden={failed}
      />
      {failed && (
        <img
          className="mascot"
          src={imageUrl("base")}
          alt="Prévia da personalização indisponível"
        />
      )}
    </>
  );
}

function encode(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) {
        reject(new Error("PNG encoding failed"));

        return;
      }

      resolve(blob);
    }, "image/png");
  });
}

export function DownloadFlower({ look }: { look: Flower }) {
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");

  function download() {
    setStatus("busy");
    renderFlower(look, 1024)
      .then(encode)
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = "mascote-flor.png";
        link.href = url;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 10000);
        setStatus("idle");
      })
      .catch(() => setStatus("error"));
  }

  return (
    <Button type="button" disabled={status === "busy"} onClick={download}>
      {{ idle: "Baixar PNG", busy: "Gerando…", error: "Tentar de novo" }[status]}
    </Button>
  );
}
