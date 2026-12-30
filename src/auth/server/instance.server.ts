import { openDatabase } from "../../database/client.server";
import { createAuth } from "./auth.server";
import { authEnvironment } from "./config.server";
import { createDelivery } from "./delivery.server";

const config = authEnvironment.parse(process.env);
export const database = openDatabase(config.DATABASE_URL);
import.meta.hot?.dispose(() => database.$client.end());

export const auth = createAuth({
  database,
  baseURL: config.BETTER_AUTH_URL,
  secret: config.BETTER_AUTH_SECRET,
  deliver: createDelivery(config.RESEND_API_KEY, config.RESEND_FROM),
});
