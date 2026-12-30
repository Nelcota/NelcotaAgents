import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema/auth";

export function openDatabase(connectionString: string, options?: string) {
  const pool = new Pool({
    connectionString,
    options,
    max: 10,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    statement_timeout: 10000,
    idle_in_transaction_session_timeout: 15000,
  });
  pool.on("error", () => console.error("Idle PostgreSQL connection failed"));

  return drizzle(pool, { schema });
}

export type Database = ReturnType<typeof openDatabase>;
