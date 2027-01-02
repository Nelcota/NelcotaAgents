CREATE TABLE "agent_attachment" (
	"execution_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"content" text NOT NULL,
	"preview" text,
	CONSTRAINT "agent_attachment_execution_id_position_pk" PRIMARY KEY("execution_id","position"),
	CONSTRAINT "agent_attachment_kind" CHECK ("agent_attachment"."kind" in ('photo','document')),
	CONSTRAINT "agent_attachment_position" CHECK ("agent_attachment"."position" between 0 and 2)
);
--> statement-breakpoint
ALTER TABLE "agent_attachment" ADD CONSTRAINT "agent_attachment_execution_id_agent_execution_id_fk" FOREIGN KEY ("execution_id") REFERENCES "agent_execution"("id") ON DELETE cascade ON UPDATE no action;