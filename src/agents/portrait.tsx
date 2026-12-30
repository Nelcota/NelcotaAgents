import type { Flower } from "./flower/design";
import { Mascot } from "./flower/toy";

export function AgentPortrait({
  look,
  video = false,
  large = false,
}: {
  look: Flower;
  video?: boolean;
  large?: boolean;
}) {
  return (
    <span className="agent-portrait" aria-hidden="true">
      <Mascot look={look} resolution={large ? 440 : 96} />
      {video && (
        <span className="clapper">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 4.5a2 2 0 0 1 3-1.7l12 7.5a2 2 0 0 1 0 3.4L9 21.2a2 2 0 0 1-3-1.7z" />
          </svg>
        </span>
      )}
    </span>
  );
}
