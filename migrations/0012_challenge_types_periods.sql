ALTER TABLE "reading_challenges" ADD COLUMN "type" text;--> statement-breakpoint
ALTER TABLE "reading_challenges" ADD COLUMN "period" text;--> statement-breakpoint
ALTER TABLE "reading_challenges" ADD COLUMN "start_date" date;--> statement-breakpoint
ALTER TABLE "reading_challenges" ADD COLUMN "end_date" date;--> statement-breakpoint
ALTER TABLE "reading_challenges" ADD COLUMN "target" text;--> statement-breakpoint
UPDATE "reading_challenges" SET
	"type" = CASE WHEN "genre" IS NULL OR "genre" = '' THEN 'books' ELSE 'genre' END,
	"target" = NULLIF("genre", ''),
	"period" = 'year',
	"start_date" = make_date("year", 1, 1),
	"end_date" = make_date("year", 12, 31);--> statement-breakpoint
ALTER TABLE "reading_challenges" ALTER COLUMN "type" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "reading_challenges" ALTER COLUMN "period" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "reading_challenges" ALTER COLUMN "start_date" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "reading_challenges" ALTER COLUMN "end_date" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "reading_challenges" DROP COLUMN "year";--> statement-breakpoint
ALTER TABLE "reading_challenges" DROP COLUMN "genre";
