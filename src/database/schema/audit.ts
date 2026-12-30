import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import type { UserAction } from "../../admin/model";
import { user } from "./auth";

export const audit = pgTable(
  "admin_event",
  {
    id: uuid().primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    targetId: text("target_id").references(() => user.id, { onDelete: "set null" }),
    action: text().$type<UserAction["action"]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (row) => [
    check("admin_action", sql`${row.action} in ('block','unblock','revoke')`),
    index("admin_event_time_idx").on(row.createdAt),
  ],
);
