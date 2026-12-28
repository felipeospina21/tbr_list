import assert from "node:assert/strict";
import test from "node:test";

import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";
import type { FinishedBook } from "../../stats/utils/readingActivity";
import { buildYearReview } from "./buildYearReview";

const finished = (
	id: string,
	finishedAt: string,
	extra: Partial<ReadingListBook> = {},
): FinishedBook => ({
	book: {
		id,
		sourceBookId: id,
		title: id,
		author: "Author",
		cover: "",
		pages: 100,
		seriesName: null,
		seriesPosition: null,
		seriesCount: null,
		seriesId: null,
		language: "en",
		position: 1,
		genres: [],
		moods: [],
		description: "",
		publisher: null,
		publisherYear: null,
		isbn10: null,
		isbn13: null,
		canonicalId: 1,
		rating: null,
		ratingCount: null,
		finishedAt: null,
		...extra,
	},
	startedAt: null,
	finishedAt: new Date(finishedAt),
});

test("summarises only the requested year", () => {
	const review = buildYearReview(
		[
			finished("a", "2025-03-10T12:00:00", {
				pages: 300,
				seriesName: "S",
				cover: "a.jpg",
			}),
			finished("b", "2025-03-20T12:00:00", {
				pages: 500,
				seriesName: "S",
				cover: "b.jpg",
			}),
			finished("c", "2025-07-01T12:00:00", { pages: 200 }),
			finished("old", "2024-01-01T12:00:00", { pages: 900 }),
		],
		2025,
	);

	assert.equal(review.booksFinished, 3);
	assert.equal(review.pagesRead, 1000);
	assert.equal(review.longestBook?.title, "b");
	assert.deepEqual(review.topSeries, {
		name: "S",
		count: 2,
		covers: ["a.jpg", "b.jpg"],
	});
	assert.equal(review.shortestBook?.title, "c");
	assert.equal(review.averagePages, 333);
	assert.equal(review.busiestMonth?.label, "Mar");
	assert.deepEqual(
		review.busiestMonth?.books.map(({ title }) => title),
		["a", "b"],
	);
	assert.equal(review.topAuthor?.count, 3);
});

test("handles a year with no books", () => {
	const review = buildYearReview([], 2025);

	assert.equal(review.booksFinished, 0);
	assert.equal(review.longestBook, null);
	assert.equal(review.shortestBook, null);
	assert.equal(review.averagePages, null);
	assert.equal(review.slowestRead, null);
	assert.equal(review.busiestMonth, null);
	assert.equal(review.topSeries, null);
});

test("skips the shortest book when it is the longest one", () => {
	const review = buildYearReview(
		[finished("a", "2025-03-10T12:00:00", { pages: 300 })],
		2025,
	);

	assert.equal(review.longestBook?.title, "a");
	assert.equal(review.shortestBook, null);
});
