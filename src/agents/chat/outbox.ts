import type { Result } from "../model";

// What travels between two pages lives in memory only. Kept in the address or in the history,
// a reload or Back would send the message again or bring back an old conversation.
let letter: { to: string; text: string } | undefined;
let arrival: { id: string; results: Result[]; runId: string | undefined } | undefined;

export function post(to: string, text: string) {
  letter = { to, text };
}

export function collect(name: string) {
  const text = letter?.to === name ? letter.text : undefined;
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
