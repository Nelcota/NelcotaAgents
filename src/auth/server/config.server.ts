import { z } from "zod";

import { databaseUrl } from "../../database/connection.server";
import { MAX_EMAIL } from "../credentials";

export const authEnvironment = z.object({
  DATABASE_URL: databaseUrl,
  BETTER_AUTH_URL: z
    .string()
    .min(1)
    .max(2048)
    .refine((value) => {
      const url = URL.parse(value);

      return (
        url !== null &&
        url.origin === value &&
        (url.protocol === "https:" || url.origin === "http://localhost:3000")
      );
    }, "Expected an HTTPS origin or http://localhost:3000"),
  BETTER_AUTH_SECRET: z.string().trim().min(32).max(256),
  RESEND_API_KEY: z.string().trim().startsWith("re_").min(20).max(256),
  RESEND_FROM: z.email().max(MAX_EMAIL).endsWith("@nelcota.com"),
});
