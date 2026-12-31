import { Actor } from "./cast/actor";
import { isCast } from "./cast/design";
import type { Mood } from "./cast/mood";
import { Mascot } from "./flower/toy";
import type { Look } from "./model";

export function AgentPortrait({
  look,
  video = false,
  large = false,
  mood,
}: {
  look: Look;
  video?: boolean;
  large?: boolean;
  mood?: Mood | undefined;
}) {
  if (mood !== undefined && isCast(look)) {
    return (
      <span className="agent-portrait" data-live aria-hidden="true">
        <Actor look={look} mood={mood} />
      </span>
    );
  }

  return (
    <span className="agent-portrait" aria-hidden="true">
      <Mascot look={look} resolution={large ? 440 : 96} />
      {video && !isCast(look) && (
        <span className="clapper">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 4.5a2 2 0 0 1 3-1.7l12 7.5a2 2 0 0 1 0 3.4L9 21.2a2 2 0 0 1-3-1.7z" />
          </svg>
        </span>
      )}
    </span>
  );
}
