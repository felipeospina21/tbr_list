-- Books added when Hardcover was the source stored language names; Google
-- Books (and the series language lookup) use ISO 639-1 codes.
UPDATE "books" SET "language" = 'en' WHERE "language" = 'English';--> statement-breakpoint
UPDATE "books" SET "language" = 'es' WHERE "language" = 'Spanish; Castilian';--> statement-breakpoint
UPDATE "books" SET "language" = 'id' WHERE "language" = 'Indonesian';
