import { z } from "zod";

const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);

export const databaseUrl = z
  .string()
  .min(1)
  .max(2048)
  .pipe(
    z.url({ protocol: /^postgres(ql)?$/ }).refine((value) => {
      const url = URL.parse(value);

      if (url === null) {
        return false;
      }

      const hasCredentials = url.username !== "" && url.password !== "";
      const validName = /^\/[a-zA-Z0-9_-]{1,63}$/.test(url.pathname);
      const local = loopback.has(url.hostname) && url.search === "";

      return (
        hasCredentials &&
        validName &&
        url.hostname !== "" &&
        url.hash === "" &&
        (local || url.search === "?sslmode=verify-full")
      );
    }, "Use a PostgreSQL URL with credentials, a database name and verified TLS outside localhost"),
  );

export const testDatabaseUrl = databaseUrl.refine(
  (value) => URL.parse(value)?.pathname.endsWith("_test") === true,
  "TEST_DATABASE_URL must name a separate database ending in _test",
);
