import assert from "node:assert/strict";
import test from "node:test";

import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";
import type { BooksByList } from "./libraryStats";
import { buildSeriesProgress } from "./seriesProgress";

const book = (
	id: string,
	seriesName: string | null,
	seriesCount: number | null = null,
): ReadingListBook => ({
	id,
	sourceBookId: id,
	title: id,
	author: "Author",
	cover: "",
	pages: 100,
	seriesName,
	seriesPosition: null,
	seriesCount,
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
});

const lists = (extra: Partial<BooksByList>): BooksByList => ({
	to_be_read: [],
	reading: [],
	finished: [],
	did_not_finish: [],
	...extra,
});

test("counts finished books against the series size", () => {
	const result = buildSeriesProgress(
		lists({
			finished: [book("a", "Dune", 6), book("b", "Dune", 6)],
			to_be_read: [book("c", "Dune", 6)],
		}),
	);

	assert.equal(result.length, 1);
	assert.equal(result[0]?.finished, 2);
	assert.equal(result[0]?.total, 6);
});

test("ignores series you have not started and standalone books", () => {
	const result = buildSeriesProgress(
		lists({
			to_be_read: [book("a", "Dune", 6)],
			finished: [book("b", null)],
		}),
	);

	assert.deepEqual(result, []);
});

test("falls back to the books we know when the size is missing", () => {
	const result = buildSeriesProgress(
		lists({
			finished: [book("a", "Dune")],
			to_be_read: [book("b", "Dune")],
		}),
	);

	assert.equal(result[0]?.total, 2);
});

test("lists completed series after unfinished ones", () => {
	const result = buildSeriesProgress(
		lists({
			finished: [book("a", "Done", 1), book("b", "Open", 5)],
		}),
	);

	assert.deepEqual(
		result.map((series) => series.name),
		["Open", "Done"],
	);
});
