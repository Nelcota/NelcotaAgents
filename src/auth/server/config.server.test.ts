import { expect, test } from "bun:test";

import { authEnvironment } from "./config.server";

const origin = authEnvironment.shape.BETTER_AUTH_URL;

test.each(["http://localhost:3000", "https://app.example.org"])(
  "accepts the authentication origin %s",
  (value) => expect(origin.parse(value)).toBe(value),
);

test.each([
  undefined,
  "",
  "invalid",
  // eslint-disable-next-line no-restricted-syntax -- Invalid input tests HTTPS enforcement without making a request.
  "http://app.example.org",
  "http://localhost:3001",
  "https://app.example.org/path",
  "https://app.example.org/",
])("reports an invalid origin as a configuration error %#", (value) =>
  expect(origin.safeParse(value).success).toBe(false),
);
