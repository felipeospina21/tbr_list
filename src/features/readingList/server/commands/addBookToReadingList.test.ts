import assert from "node:assert/strict";
import test from "node:test";

import type { SearchBook } from "@/features/search/types/search.types";
import { addBookToReadingList } from "./addBookToReadingList";
import { upsertBook } from "./upsertBook";

// Test doubles only implement the query-builder calls the code under test uses.
type Tx = Parameters<typeof upsertBook>[1];
type DbClientStub = NonNullable<
	Parameters<typeof addBookToReadingList>[1]
>["dbClient"];
type UpsertedBook = Awaited<ReturnType<typeof upsertBook>>;

function createInsertBuilder(options: {
	returningRows: unknown[];
	onValues?: (values: unknown) => void;
	mode: "single" | "batch";
}) {
	return {
		values(values: unknown) {
			options.onValues?.(values);

			if (options.mode === "batch") {
				return Promise.resolve(options.returningRows);
			}

			return {
				onConflictDoNothing() {
					return {
						returning: async () => options.returningRows,
					};
				},
				onConflictDoUpdate() {
					return {
						returning: async () => options.returningRows,
					};
				},
			};
		},
	};
}

test("upsertBook persists a Google-sourced book with a numeric canonical ID", async () => {
	const insertedValues: Record<string, unknown> = {};
	let existingLookupCalls = 0;

	const tx = {
		query: {
			books: {
				findFirst: async () => {
					existingLookupCalls += 1;
					return null;
				},
			},
		},
		insert: () =>
			createInsertBuilder({
				mode: "single",
				returningRows: [
					{
						id: "book-row-id",
					},
				],
				onValues: (values) => {
					Object.assign(insertedValues, values as Record<string, unknown>);
				},
			}),
	} as unknown as Tx;

	const googleBook: SearchBook = {
		id: "source:google-books:google-volume-id",
		source: "google-books",
		sourceBookId: "google-volume-id",
		bookId: 987654321,
		isbn10: null,
		isbn13: null,
		title: "Google Title",
		subtitle: null,
		author: "Google Author",
		pages: 190,
		language: "en",
		publishedYear: 2024,
		publishedDate: "2024-03-11",
		publisher: "Google Press",
		averageRating: null,
		ratingsCount: null,
		description: "Google description.",
		cover: "https://example.com/google.jpg",
		accent: "from-[#bfdbfe] to-[#2563eb]",
		seriesName: null,
		seriesPosition: null,
		seriesCount: null,
		seriesId: null,
		genres: [],
		moods: [],
		provider: "Google Books",
	};

	const result = await upsertBook(googleBook, tx);

	assert.equal(existingLookupCalls, 1);
	assert.equal(result.id, "book-row-id");
	assert.equal(insertedValues.canonicalId, googleBook.bookId);
	assert.equal(insertedValues.primarySource, "google-books");
	assert.equal(insertedValues.primarySourceBookId, "google-volume-id");
	assert.equal(insertedValues.title, "Google Title");
	assert.equal(insertedValues.author, "Google Author");
	assert.equal(insertedValues.description, "Google description.");
});

test("addBookToReadingList wires a Google-sourced book through the write flow", async () => {
	const listRow = {
		id: "list-id",
		userId: "user-1",
		type: "to_be_read",
		name: "To Be Read",
	};
	const insertedItems: Array<Record<string, unknown>> = [];
	const upsertedSessions: Array<Record<string, unknown>> = [];
	let upsertBookArgs = null as SearchBook | null;

	const tx = {
		query: {
			readingLists: {
				findFirst: async () => null,
			},
			readingListItems: {
				findFirst: async () => null,
			},
		},
		insert: () => {
			const callIndex = insertedItems.length;

			if (callIndex === 0) {
				return createInsertBuilder({
					mode: "single",
					returningRows: [listRow],
					onValues: (values) => {
						insertedItems.push(values as Record<string, unknown>);
					},
				});
			}

			return createInsertBuilder({
				mode: "batch",
				returningRows: [],
				onValues: (values) => {
					insertedItems.push(values as Record<string, unknown>);
				},
			});
		},
		select: () => ({
			from: () => ({
				where: async () => [{ maxPosition: 3 }],
			}),
		}),
	} as unknown as Tx;

	const dbClient = {
		transaction: async (callback: (tx: Tx) => Promise<unknown>) => {
			return callback(tx);
		},
	} as unknown as DbClientStub;

	const googleBook: SearchBook = {
		id: "source:google-books:google-volume-id",
		source: "google-books",
		sourceBookId: "google-volume-id",
		bookId: 987654321,
		isbn10: null,
		isbn13: null,
		title: "Google Title",
		subtitle: null,
		author: "Google Author",
		pages: 190,
		language: "en",
		publishedYear: 2024,
		publishedDate: "2024-03-11",
		publisher: "Google Press",
		averageRating: null,
		ratingsCount: null,
		description: "Google description.",
		cover: "https://example.com/google.jpg",
		accent: "from-[#bfdbfe] to-[#2563eb]",
		seriesName: null,
		seriesPosition: null,
		seriesCount: null,
		seriesId: null,
		genres: [],
		moods: [],
		provider: "Google Books",
	};

	const result = await addBookToReadingList(
		{
			userId: "user-1",
			type: "to_be_read",
			book: googleBook,
		},
		{
			dbClient,
			enrichBookFn: async (book) => ({ ...book, moods: ["hopeful"] }),
			upsertBookFn: async (book) => {
				upsertBookArgs = book;
				return { id: "upserted-book-id" } as UpsertedBook;
			},
			upsertUserReadingSessionFn: async (input) => {
				upsertedSessions.push(input as unknown as Record<string, unknown>);
			},
		},
	);

	assert.equal(result.id, "upserted-book-id");
	assert.equal(upsertBookArgs?.source, "google-books");
	assert.equal(upsertBookArgs?.sourceBookId, "google-volume-id");
	assert.equal(insertedItems.length, 2);
	assert.equal(insertedItems[1].listId, "list-id");
	assert.equal(insertedItems[1].bookId, "upserted-book-id");
	assert.equal(insertedItems[1].position, 4);
	assert.equal(upsertedSessions[0].status, "to_be_read");
	assert.equal(upsertedSessions[0].bookId, "upserted-book-id");
});
