import { eq } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { books, readingListItems, readingLists } from "@/db/schema";
import { searchGoogleBooks } from "@/features/search/api/searchGoogleBooks";
import type { SearchBook } from "@/features/search/types/search.types";
import { pickSeriesBookMatch } from "@/features/series/server/pickSeriesBookMatch";
import { normalizeIsbn } from "@/lib/book";
import { bookMatchKeys, titleAuthorKey } from "../../utils/bookMatchKeys";
import {
	type ParsedPastRead,
	parsePastReadsCsv,
} from "../../utils/parsePastReadsCsv";
import {
	type PastReadSlot,
	spreadPastReads,
} from "../../utils/spreadPastReads";
import { addBookToReadingList } from "./addBookToReadingList";
import { upsertUserReadingSession } from "./upsertUserReadingSession";

type OwnedBook = Parameters<typeof bookMatchKeys>[0];

export type BackfillPastReadsDeps = {
	searchFn?: typeof searchGoogleBooks;
	addFn?: typeof addBookToReadingList;
	upsertSessionFn?: typeof upsertUserReadingSession;
	/** Every book in any of the user's lists. */
	loadOwnedBooksFn?: (userId: string) => Promise<OwnedBook[]>;
	now?: Date;
	log?: (message: string) => void;
};

export type PastReadOutcome =
	| "planned"
	| "added"
	| "skipped"
	| "unmatched"
	| "failed";

export type PastReadResult = {
	row: ParsedPastRead;
	slot: PastReadSlot;
	outcome: PastReadOutcome;
	detail?: string;
};

export class PastReadsCsvInvalidError extends Error {
	constructor(readonly problems: { line: number; message: string }[]) {
		super(
			`Invalid CSV:\n${problems.map((p) => `  line ${p.line}: ${p.message}`).join("\n")}`,
		);
	}
}

async function loadOwnedBooks(userId: string): Promise<OwnedBook[]> {
	return db
		.select({
			id: books.id,
			isbn10: books.isbn10,
			isbn13: books.isbn13,
			title: books.title,
			author: books.author,
		})
		.from(readingListItems)
		.innerJoin(readingLists, eq(readingListItems.listId, readingLists.id))
		.innerJoin(books, eq(readingListItems.bookId, books.id))
		.where(eq(readingLists.userId, userId));
}

/** Looks the book up like a manual search; null without a confident match. */
export async function findPastReadMatch(
	row: Pick<ParsedPastRead, "title" | "author" | "isbn">,
	searchFn: typeof searchGoogleBooks,
): Promise<SearchBook | null> {
	if (row.isbn) {
		const isbn = normalizeIsbn(row.isbn);
		const { results } = await searchFn(`isbn:${isbn}`);
		const byIsbn = results.find(
			(book) => book.isbn10 === isbn || book.isbn13 === isbn,
		);
		const match = byIsbn ?? pickSeriesBookMatch(results, row);
		if (match) return match;
	}

	const { results } = await searchFn(`${row.title} ${row.author}`.trim());
	return pickSeriesBookMatch(results, row);
}

const rowLabel = (row: ParsedPastRead) =>
	`line ${row.line}: ${row.title} - ${row.author}`;

/**
 * One-off import of books read in past years as `finished`. Dates are spread
 * over each year's months (see spreadYear) across all non-duplicate CSV rows,
 * so re-running after a partial failure gives the same dates. Rows already in
 * any of the user's lists are skipped and never modified. Rows are processed
 * one at a time. Nothing is written when `dryRun` is true.
 */
export async function backfillPastReads({
	csvText,
	userId,
	dryRun,
	deps = {},
}: {
	csvText: string;
	userId: string;
	dryRun: boolean;
	deps?: BackfillPastReadsDeps;
}) {
	const searchFn = deps.searchFn ?? searchGoogleBooks;
	const addFn = deps.addFn ?? addBookToReadingList;
	const upsertSessionFn = deps.upsertSessionFn ?? upsertUserReadingSession;
	const loadOwned = deps.loadOwnedBooksFn ?? loadOwnedBooks;
	const now = deps.now ?? new Date();

	const { rows, errors } = parsePastReadsCsv(csvText);
	if (errors.length > 0) throw new PastReadsCsvInvalidError(errors);

	const owned = new Set(
		(await loadOwned(userId)).flatMap((book) => bookMatchKeys(book)),
	);

	// Drop duplicates inside the file; the first occurrence wins.
	const results: PastReadResult[] = [];
	const unique: ParsedPastRead[] = [];
	const duplicates: ParsedPastRead[] = [];
	const inFile = new Set<string>();
	for (const row of rows) {
		const keys = [titleAuthorKey(row.title, row.author)];
		if (row.isbn) keys.push(`isbn:${normalizeIsbn(row.isbn).toLowerCase()}`);
		if (keys.some((key) => inFile.has(key))) {
			duplicates.push(row);
			continue;
		}
		for (const key of keys) inFile.add(key);
		unique.push(row);
	}

	const slots = spreadPastReads(unique, now);

	for (const [i, row] of unique.entries()) {
		const slot = slots[i] as PastReadSlot;
		const done = (outcome: PastReadOutcome, detail?: string) => {
			results.push({ row, slot, outcome, detail });
		};

		try {
			const rowKeys = bookMatchKeys({
				isbn13: row.isbn,
				isbn10: row.isbn,
				title: row.title,
				author: row.author,
			});
			if (rowKeys.some((key) => owned.has(key))) {
				done("skipped", "already in your lists");
				continue;
			}

			const match = await findPastReadMatch(row, searchFn);
			if (!match) {
				done("unmatched", "no confident match");
				continue;
			}
			if (bookMatchKeys(match).some((key) => owned.has(key))) {
				done("skipped", "already in your lists");
				continue;
			}

			if (dryRun) {
				done("planned", `${match.title} - ${match.author}`);
				continue;
			}

			const added = await addFn({ userId, type: "finished", book: match });
			// Exact computed dates, not "now"; progress is full like the app does.
			await upsertSessionFn({
				userId,
				bookId: added.id,
				status: "finished",
				startedReadingAt: slot.startedReadingAt,
				finishedAt: slot.finishedAt,
				progressPercent: 100,
			});
			for (const key of bookMatchKeys(match)) owned.add(key);
			done("added", `finished ${slot.finishedAt.toISOString().slice(0, 10)}`);
		} catch (error) {
			done("failed", String(error));
		}

		if (!dryRun) {
			const last = results[results.length - 1];
			deps.log?.(
				`${rowLabel(row)}: ${last?.outcome}${last?.detail ? ` (${last.detail})` : ""}`,
			);
		}
	}

	const count = (outcome: PastReadOutcome) =>
		results.filter((r) => r.outcome === outcome).length;

	return {
		results,
		duplicates,
		summary: {
			total: rows.length,
			toAdd: count("planned"),
			added: count("added"),
			skipped: count("skipped") + duplicates.length,
			unmatched: count("unmatched"),
			failed: count("failed"),
		},
	};
}
