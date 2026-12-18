import assert from "node:assert/strict";
import test from "node:test";

import { mapGoogleBooksVolume } from "./searchGoogleBooks";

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

test("Google Books canonical IDs fit in a Postgres integer", () => {
	for (let i = 0; i < 500; i++) {
		const { bookId } = mapGoogleBooksVolume({ id: `volume-${i}` });
		assert.ok(Number.isInteger(bookId) && bookId > 0 && bookId <= 2147483647);
	}
});

test("treats a Google page count of 0 as unknown", () => {
	const book = mapGoogleBooksVolume({
		id: "google-volume-zero",
		volumeInfo: { title: "No Pages", pageCount: 0 },
	});

	assert.equal(book.pages, null);
});
