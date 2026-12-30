import { defineConfig } from "drizzle-kit";

import { databaseUrl } from "./src/database/connection.server";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/database/schema/*.ts",
  out: "./src/database/migrations",
  dbCredentials: { url: databaseUrl.parse(process.env.DATABASE_URL) },
  strict: true,
});
