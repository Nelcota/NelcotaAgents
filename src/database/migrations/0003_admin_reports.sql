CREATE TABLE "admin_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" text,
	"target_id" text,
	"action" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_action" CHECK ("admin_event"."action" in ('block','unblock','revoke'))
);
--> statement-breakpoint
ALTER TABLE "admin_event" ADD CONSTRAINT "admin_event_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_event" ADD CONSTRAINT "admin_event_target_id_user_id_fk" FOREIGN KEY ("target_id") REFERENCES "user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_event_time_idx" ON "admin_event" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "execution_time_idx" ON "agent_execution" USING btree ("started");