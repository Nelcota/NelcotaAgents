import { ViewTransition } from "react";

import { AccessForm } from "./form/access-form";

type AccessProps = { email: string | null; token?: string };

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

export function Access(props: AccessProps) {
  const guest = props.token === undefined ? "login" : "reset";
  const initial = props.email === null ? guest : "account";

  return (
    <main className="access">
      <div className="content">
        <div className="brand">
          Nelcota<span>Agents</span>
        </div>
        <div className="hands" aria-hidden="true">
          <Hand side="left" />
          <Hand side="right" />
        </div>
        <ViewTransition name="access-panel">
          <AccessForm
            key={props.token ?? initial}
            email={props.email}
            token={props.token ?? ""}
            initial={initial}
          />
        </ViewTransition>
      </div>
    </main>
  );
}
