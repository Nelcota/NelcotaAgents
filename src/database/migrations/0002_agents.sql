CREATE TABLE "agent" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"appearance" jsonb NOT NULL,
	"instructions" text NOT NULL,
	"task" text NOT NULL,
	"rhythm" text NOT NULL,
	"time" text NOT NULL,
	"paused" boolean DEFAULT false NOT NULL,
	"next_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "agent_execution" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agent_id" uuid NOT NULL,
	"prompt" text NOT NULL,
	"scheduled" boolean NOT NULL,
	"started" timestamp with time zone DEFAULT now() NOT NULL,
	"status" text NOT NULL,
	"output" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "agent_usage" (
	"day" text NOT NULL,
	"bucket" text NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "agent_usage_day_bucket_pk" PRIMARY KEY("day","bucket")
);
--> statement-breakpoint
ALTER TABLE "agent" ADD CONSTRAINT "agent_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_execution" ADD CONSTRAINT "agent_execution_agent_id_agent_id_fk" FOREIGN KEY ("agent_id") REFERENCES "agent"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_owner_idx" ON "agent" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "agent_due_idx" ON "agent" USING btree ("next_at");--> statement-breakpoint
CREATE INDEX "agent_execution_idx" ON "agent_execution" USING btree ("agent_id","started");
