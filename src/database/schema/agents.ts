import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import type { StoredLook } from "../../agents/flower/stored";
import type { Definition } from "../../agents/model";
import { user } from "./auth";

export const agents = pgTable(
  "agent",
  {
    id: uuid().defaultRandom().primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text().notNull(),
    appearance: jsonb().$type<StoredLook>().notNull(),
    instructions: text().notNull(),
    task: text().notNull(),
    rhythm: text().$type<Definition["rhythm"]>().notNull(),
    time: text().notNull(),
    paused: boolean().notNull().default(false),
    nextAt: timestamp("next_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (row) => [index("agent_owner_idx").on(row.ownerId), index("agent_due_idx").on(row.nextAt)],
);

export const executions = pgTable(
  "agent_execution",
  {
    id: uuid().defaultRandom().primaryKey(),
    agentId: uuid("agent_id")
      .notNull()
      .references(() => agents.id, { onDelete: "cascade" }),
    prompt: text().notNull(),
    scheduled: boolean().notNull(),
    started: timestamp({ withTimezone: true }).defaultNow().notNull(),
    status: text().$type<"running" | "done" | "failed">().notNull(),
    output: text().notNull().default(""),
  },
  (row) => [
    index("agent_execution_idx").on(row.agentId, row.started),
    index("execution_time_idx").on(row.started),
  ],
);

export const usage = pgTable(
  "agent_usage",
  {
    day: text().notNull(),
    bucket: text().notNull(),
    count: integer().notNull(),
  },
  (row) => [primaryKey({ columns: [row.day, row.bucket] })],
);
