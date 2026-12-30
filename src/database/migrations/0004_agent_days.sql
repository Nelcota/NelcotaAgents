ALTER TABLE "agent" ALTER COLUMN "rhythm" SET DEFAULT 'manual';--> statement-breakpoint
ALTER TABLE "agent" ADD COLUMN "days" smallint[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "agent" ADD CONSTRAINT "agent_days_check" CHECK ("agent"."days" <@ array[1,2,3,4,5,6,7]::smallint[]);--> statement-breakpoint
UPDATE "agent" SET "days" = CASE "rhythm"
	WHEN 'daily' THEN '{1,2,3,4,5,6,7}'::smallint[]
	WHEN 'weekdays' THEN '{1,2,3,4,5}'::smallint[]
	WHEN 'monday' THEN '{1}'::smallint[]
	ELSE '{}'::smallint[]
END;
