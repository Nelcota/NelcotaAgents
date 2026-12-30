import { expect, test } from "bun:test";

import { hexToRgb, hsvToRgb, rgbToHex, rgbToHsv } from "./color-picker-colors";
import { createColorPickerStore } from "./color-picker-store";

test("Dice UI preserves the exact hex value of a preset when opening the editor", () => {
  const color = hexToRgb("#ffc300");
  const store = createColorPickerStore({ color, hsv: rgbToHsv(color), open: false });
  store.setOpen(true);
  expect(rgbToHex(store.state.color)).toBe("#ffc300");
  store.syncValue("#00ff00");
  expect(store.state.hsv).toMatchObject({ h: 120, s: 100, v: 100 });
});

test("a controlled picker keeps the selected hue when changing saturation", () => {
  const color = hexToRgb("#ffffff");
  const store = createColorPickerStore({ color, hsv: rgbToHsv(color), open: true });
  const changes: string[] = [];
  store.setContext({ isValueControlled: true, onValueChange: (value) => changes.push(value) });
  store.syncValue("#ffffff");
  const blue = { h: 240, s: 0, v: 100, a: 1 };
  store.setColor(hsvToRgb(blue), blue);
  expect(store.state.hsv.h).toBe(240);
  const saturated = { ...store.state.hsv, s: 100 };
  store.setColor(hsvToRgb(saturated), saturated);
  expect(changes).toEqual(["#0000ff"]);
  store.syncValue("#0000ff");
  expect(store.state.hsv).toEqual(saturated);
});
