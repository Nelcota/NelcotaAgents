export const HOURS = 24;
export const MINUTES = 60;

export function two(value: number) {
  return String(value).padStart(2, "0");
}

export function splitTime(time: string) {
  const [hour = 0, minute = 0] = time.split(":").map(Number);

  return { hour, minute };
}

export function joinTime(hour: number, minute: number) {
  return `${two(hour)}:${two(minute)}`;
}

// The wheel has no end: one before zero is the last value.
export function turn(value: number, by: number, size: number) {
  return (((value + by) % size) + size) % size;
}

export function parseTime(text: string) {
  const found = /^([01]?\d|2[0-3])\s?[:h.]?\s?([0-5]\d)$/i.exec(text.trim());

  return found === null ? null : joinTime(Number(found[1]), Number(found[2]));
}

// Two digits complete a value, and so does a first digit that no longer fits a second one.
// A second digit that does not fit, such as 29 hours, starts the value again.
export function typeDigit(typed: string, digit: string, size: number) {
  const joined = typed + digit;
  const text = Number(joined) < size ? joined : digit;
  const value = Number(text);
  const complete = text.length === 2 || value * 10 >= size;

  return { typed: complete ? "" : text, value, complete };
}
