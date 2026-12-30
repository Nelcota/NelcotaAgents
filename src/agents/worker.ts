import { openDatabase } from "../database/client.server";
import { databaseUrl } from "../database/connection.server";
import { runDue } from "./runner.server";

const db = openDatabase(databaseUrl.parse(process.env.DATABASE_URL));

async function tick() {
  try {
    await runDue(db);
  } catch {
    console.error("Agent scheduler could not process due jobs");
  }

  setTimeout(() => {
    tick().catch(() => console.error("Agent scheduler stopped"));
  }, 15000);
}

await tick();
