-- Moods are stored lowercase. Re-insert existing ones lowercased (merging
-- case variants of the same mood), then drop the originals.
INSERT INTO "book_moods" ("book_id", "mood", "created_at")
SELECT "book_id", lower(trim("mood")), min("created_at")
FROM "book_moods"
GROUP BY "book_id", lower(trim("mood"))
ON CONFLICT DO NOTHING;--> statement-breakpoint
DELETE FROM "book_moods" WHERE "mood" <> lower(trim("mood"));
