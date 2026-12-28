import assert from "node:assert/strict";
import test from "node:test";

import { createBookSearchResponse } from "@/features/search/api/bookSearchResponse";

test("returns an empty success payload for short queries", async () => {
	let searchCalls = 0;

	const response = await createBookSearchResponse("a", async () => {
		searchCalls += 1;
		return { results: [] };
	});

	const payload = await response.json();

	assert.equal(response.status, 200);
	assert.equal(searchCalls, 0);
	assert.equal(payload.success, true);
	assert.deepEqual(payload.data.results, []);
});

test("returns Google-backed search results", async () => {
	const response = await createBookSearchResponse("dune", async (query) => {
		assert.equal(query, "dune");
		return {
			results: [
				{
					id: "google-books-1",
					source: "google-books",
					sourceBookId: "google-books-1",
					bookId: 12345,
					isbn10: null,
					isbn13: null,
					title: "Dune",
					subtitle: null,
					author: "Frank Herbert",
					pages: 412,
					language: "en",
					publishedYear: 1965,
					publishedDate: "1965-08-01",
					publisher: "Ace",
					averageRating: 4.5,
					ratingsCount: 1000,
					description: "Classic science fiction.",
					cover: "https://example.com/dune.jpg",
					accent: "from-[#fed7aa] to-[#ea580c]",
					seriesName: null,
					seriesPosition: null,
					seriesCount: null,
					seriesId: null,
					genres: ["Science Fiction"],
					moods: ["epic"],
					provider: "Google Books",
				},
			],
		};
	});

	const payload = await response.json();

	assert.equal(response.status, 200);
	assert.equal(payload.success, true);
	assert.equal(payload.data.results[0].title, "Dune");
	assert.equal(payload.data.results[0].provider, "Google Books");
});

test("returns a handled error when the Google search fails", async () => {
	const originalConsoleError = console.error;
	console.error = () => {};

	try {
		const response = await createBookSearchResponse("dune", async () => {
			throw new Error("Google Books is down");
		});

		const payload = await response.json();

		assert.equal(response.status, 500);
		assert.equal(payload.success, false);
		assert.equal(payload.error.code, "INTERNAL_SERVER_ERROR");
	} finally {
		console.error = originalConsoleError;
	}
});

test("passes the start index to the search", async () => {
	let startIndex: number | undefined;

	await createBookSearchResponse(
		"dune",
		async (_query, options) => {
			startIndex = options.startIndex;
			return { results: [] };
		},
		10,
	);

	assert.equal(startIndex, 10);
});
