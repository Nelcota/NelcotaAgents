import type { Attachment } from "../attachment";
import type { Letter, Result } from "../model";
import type { Preset } from "../presets";

// What travels between two pages lives in memory only. Kept in the address or in the history,
// a reload or Back would send the message again or bring back an old conversation.
let letter: { to: string; text: string } | undefined;
let arrival:
  | {
      id: string;
      results: Result[];
      draft: string;
      files: Attachment[];
      unsent: Letter[];
    }
  | undefined;

// Addressed to the model: the agent that came from it may have another name.
export function post(to: Preset["name"], text: string) {
  letter = { to, text };
}

export function collect(model: string | undefined) {
  const text = letter !== undefined && letter.to === model ? letter.text : undefined;
  letter = undefined;

  return text;
}

export function announce(news: NonNullable<typeof arrival>) {
  arrival = news;
}

export function arrivalOf(id: string | undefined) {
  return arrival?.id === id ? arrival : undefined;
}

export function forgetArrival() {
  arrival = undefined;
}
