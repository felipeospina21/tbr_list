import assert from "node:assert/strict";
import test from "node:test";

import type { SearchBook } from "../types/search.types";
import {
	enrichGoogleBookWithHardcover,
	mapGoogleBooksVolume,
	shouldEnrichWithHardcover,
} from "./searchGoogleBooks";

test("maps Google Books volumes with safe fallbacks", () => {
	const book = mapGoogleBooksVolume({
		id: "google-volume-123",
		volumeInfo: {
			title: "The Empty Book",
		},
	});

	assert.equal(book.source, "google-books");
	assert.equal(book.sourceBookId, "google-volume-123");
	assert.equal(book.title, "The Empty Book");
	assert.equal(book.author, "Unknown author");
	assert.equal(book.description, "No description available.");
	assert.equal(book.cover.startsWith("data:image/svg+xml"), true);
	assert.equal(book.isbn10, null);
	assert.equal(book.isbn13, null);
	assert.equal(book.language, null);
	assert.equal(book.publisher, null);
	assert.equal(book.publishedDate, null);
	assert.equal(book.publishedYear, null);
	assert.equal(book.pages, null);
	assert.deepEqual(book.genres, []);
	assert.deepEqual(book.moods, []);
	assert.equal(book.provider, "Google Books");
});

test("maps Google Books identifiers and published dates when present", () => {
	const book = mapGoogleBooksVolume({
		id: "google-volume-456",
		volumeInfo: {
			title: "The Named Book",
			authors: ["Ada Lovelace"],
			description: "A proper description.",
			pageCount: 321,
			categories: ["Fiction", "Adventure"],
			language: "en",
			publisher: "Acme Press",
			publishedDate: "2024-10-05",
			averageRating: 4.2,
			ratingsCount: 128,
			imageLinks: {
				thumbnail: "http://example.com/cover.jpg",
			},
			industryIdentifiers: [
				{ type: "ISBN_13", identifier: "978-1-23456-789-7" },
				{ type: "ISBN_10", identifier: "1 2345 6789 X" },
			],
		},
	});

	assert.equal(book.author, "Ada Lovelace");
	assert.equal(book.cover, "https://example.com/cover.jpg");
	assert.equal(book.isbn13, "9781234567897");
	assert.equal(book.isbn10, "123456789X");
	assert.equal(book.publishedDate, "2024-10-05");
	assert.equal(book.publishedYear, 2024);
	assert.deepEqual(book.genres, ["Fiction", "Adventure"]);
	assert.equal(book.averageRating, 4.2);
	assert.equal(book.ratingsCount, 128);
});

test("skips Hardcover enrichment when Google data is already complete", async () => {
	const completeBook = {
		...mapGoogleBooksVolume({
			id: "google-complete",
			volumeInfo: {
				title: "Complete Title",
				authors: ["Complete Author"],
				description: "Complete description.",
				pageCount: 200,
				categories: ["Literary Fiction"],
				language: "en",
				publisher: "Complete Press",
				publishedDate: "2023-09-12",
				averageRating: 4.5,
				ratingsCount: 50,
				imageLinks: {
					thumbnail: "https://example.com/cover.jpg",
				},
			},
		}),
		moods: ["calm"],
		seriesName: "The Complete Series",
		seriesPosition: 1,
		seriesCount: 3,
	} satisfies SearchBook;

	let searchCalls = 0;
	const result = await enrichGoogleBookWithHardcover(
		completeBook,
		async () => {
			searchCalls += 1;
			return { results: [] };
		},
	);

	assert.equal(searchCalls, 0);
	assert.equal(result, completeBook);
	assert.equal(shouldEnrichWithHardcover(completeBook), false);
});

test("enriches incomplete Google data from Hardcover when available", async () => {
	const googleBook = mapGoogleBooksVolume({
		id: "google-incomplete",
		volumeInfo: {
			title: "Incomplete Title",
			authors: ["Primary Author"],
		},
	});

	const hardcoverBook = {
		...googleBook,
		source: "hardcover",
		sourceBookId: "hardcover-1",
		bookId: 9001,
		title: "Incomplete Title",
		author: "Primary Author",
		description: "Hardcover description.",
		cover: "https://covers.example/hardcover.jpg",
		publisher: "Hardcover Press",
		publishedDate: "2025-03-10",
		publishedYear: 2025,
		pages: 240,
		language: "en",
		genres: ["Fantasy"],
		moods: ["hopeful", "wistful"],
		seriesName: "Hardcover Series",
		seriesPosition: 2,
		seriesCount: 5,
		provider: "Hardcover",
	} satisfies SearchBook;

	let searchCalls = 0;
	const result = await enrichGoogleBookWithHardcover(
		googleBook,
		async () => {
			searchCalls += 1;
			return { results: [hardcoverBook] };
		},
	);

	assert.equal(searchCalls, 1);
	assert.equal(result.description, "Hardcover description.");
	assert.equal(result.cover, "https://covers.example/hardcover.jpg");
	assert.equal(result.publisher, "Hardcover Press");
	assert.equal(result.pages, 240);
	assert.deepEqual(result.moods, ["hopeful", "wistful"]);
	assert.deepEqual(result.genres, ["Fantasy"]);
	assert.equal(shouldEnrichWithHardcover(googleBook), true);
});
