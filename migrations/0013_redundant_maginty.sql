ALTER TABLE "reading_challenges" ADD COLUMN "book_id" uuid;--> statement-breakpoint
ALTER TABLE "reading_challenges" ADD CONSTRAINT "reading_challenges_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
DELETE FROM "reading_challenges" WHERE "type" = 'series';
