import { expect, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import * as actions from "./actions";
import * as navigation from "./navigation";
import * as people from "./people";
import * as status from "./status";
import * as work from "./work";

const groups = [actions, navigation, people, status, work];
const icons = groups.flatMap((group) => Object.entries(group));
const styles = await Bun.file(import.meta.dir + "/icons.css").text();

test("every icon has its own name and drawing", () => {
  const drawings = icons.map(([, Icon]) => renderToStaticMarkup(<Icon />));
  expect(new Set(icons.map(([name]) => name)).size).toBe(icons.length);
  expect(new Set(drawings).size).toBe(icons.length);
});

test.each(icons)("%s is decorative, takes the text color and stays on the grid", (_, Icon) => {
  const html = renderToStaticMarkup(<Icon />);
  expect(html).toContain('aria-hidden="true"');
  expect(html).toContain('viewBox="0 0 24 24"');
  expect(html).not.toMatch(/#[\da-f]{3,8}|NaN|undefined/i);
});

test("every movement used by an icon exists in the stylesheet", () => {
  const html = icons.map(([, Icon]) => renderToStaticMarkup(<Icon />)).join("");
  const moves = new Set([...html.matchAll(/data-move="([\w-]+)"/g)].map(([, move]) => move));
  expect([...moves].filter((move) => !styles.includes(`[data-move="${move}"]`))).toEqual([]);
});

test("only the running icon moves without the pointer", () => {
  const looping = icons.filter(([, Icon]) =>
    renderToStaticMarkup(<Icon />).includes('data-move="load"'),
  );
  expect(looping.map(([name]) => name)).toEqual(["Running"]);
  expect(styles.match(/infinite/g)).toHaveLength(1);
});

test("the solid state keeps the parts drawn beside the silhouette", () => {
  const beside = [people.User, people.Users, people.Laptop, navigation.Runs, navigation.Bell];
  for (const Icon of beside) {
    expect(renderToStaticMarkup(<Icon />)).not.toContain("glyph-inset");
  }

  expect(renderToStaticMarkup(<navigation.Bot />)).toContain("glyph-inset");
});
