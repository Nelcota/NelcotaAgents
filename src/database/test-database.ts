import { expect } from "bun:test";

import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";

import { openDatabase } from "./client.server";
import { testDatabaseUrl } from "./connection.server";

export async function createTestDatabase() {
  const url = testDatabaseUrl.parse(process.env.TEST_DATABASE_URL);
  const name = "test_" + crypto.randomUUID().replaceAll("-", "");
  const schema = sql.identifier(name);
  const database = openDatabase(url, "-c search_path=" + name);
  let created = false;

  async function close() {
    try {
      if (created) {
        await database.execute(sql`drop schema ${schema} cascade`);
      }
    } finally {
      await database.$client.end();
    }
  }

  try {
    const result = await database.execute(sql`select current_database() as name`);
    expect(result.rows[0]?.name).toBe(new URL(url).pathname.slice(1));
    await database.execute(sql`create schema ${schema}`);
    created = true;
    await migrate(database, {
      migrationsFolder: "src/database/migrations",
      migrationsSchema: name,
    });

    return { database, close };
  } catch (error) {
    await close();
    throw error;
  }
}
