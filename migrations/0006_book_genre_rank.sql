ALTER TABLE "book_genres" ADD COLUMN "rank" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Rank existing genres in the order they were inserted (physical row order),
-- which is the order the source API returned them.
UPDATE "book_genres" AS g
SET "rank" = ranked.rn - 1
FROM (
	SELECT ctid, row_number() OVER (PARTITION BY "book_id" ORDER BY ctid) AS rn
	FROM "book_genres"
) AS ranked
WHERE g.ctid = ranked.ctid;
