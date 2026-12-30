import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import type { StoredLook } from "../../agents/flower/stored";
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
    // Replaced by days. It stays until no running version reads it.
    rhythm: text().notNull().default("manual"),
    days: smallint().array().notNull().default([]),
    time: text().notNull(),
    paused: boolean().notNull().default(false),
    nextAt: timestamp("next_at", { withTimezone: true }),
    // The model it came from. The name can change, so it does not identify the model.
    model: text(),
    // Where the current conversation starts. Earlier runs remain in the history.
    talkSince: timestamp("talk_since", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (row) => [
    index("agent_owner_idx").on(row.ownerId),
    index("agent_due_idx").on(row.nextAt),
    check("agent_days_check", sql`${row.days} <@ array[1,2,3,4,5,6,7]::smallint[]`),
  ],
);

export const executions = pgTable(
  "agent_execution",
  {
    id: uuid().defaultRandom().primaryKey(),
    agentId: uuid("agent_id")
      .notNull()
      .references(() => agents.id, { onDelete: "cascade" }),
    // Chosen by the browser, so a message sent again finds its run. Empty in routines and old runs.
    messageId: uuid("message_id"),
    prompt: text().notNull(),
    scheduled: boolean().notNull(),
    started: timestamp({ withTimezone: true }).defaultNow().notNull(),
    status: text().$type<"running" | "done" | "failed">().notNull(),
    output: text().notNull().default(""),
  },
  (row) => [
    index("agent_execution_idx").on(row.agentId, row.started),
    index("execution_time_idx").on(row.started),
    uniqueIndex("agent_execution_message_idx").on(row.agentId, row.messageId),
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
