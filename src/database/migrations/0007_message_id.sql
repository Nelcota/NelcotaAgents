ALTER TABLE "agent_execution" ADD COLUMN "message_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "agent_execution_message_idx" ON "agent_execution" USING btree ("agent_id","message_id");