import assert from "node:assert/strict";
import test from "node:test";

import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";
import type { SeriesBook } from "../../series/types/series.types";
import type { BooksByList } from "../../stats/utils/libraryStats";
import {
	findSeriesLanguage,
	listMainBooks,
	missingBooks,
	parseSeriesId,
	unfinishedBooks,
} from "./seriesChallengeBooks";

const hc = (position: number, isNovella = false): SeriesBook => ({
	hardcoverBookId: position * 10,
	position,
	isNovella,
	title: `HC ${position}`,
	author: "Author",
	cover: null,
	releaseYear: null,
	rating: null,
	ratingCount: null,
});

const listed = (id: string, seriesPosition: number): ReadingListBook =>
	({
		id,
		title: `Lib ${seriesPosition}`,
		seriesId: 7,
		seriesPosition,
		language: "es",
	}) as unknown as ReadingListBook;

const lists = {
	finished: [listed("a", 1)],
	reading: [],
	to_be_read: [listed("c", 3)],
} as unknown as BooksByList;

test("parseSeriesId reads id keys only", () => {
	assert.equal(parseSeriesId("id:42"), 42);
	assert.equal(parseSeriesId("name:dune"), null);
});

test("listMainBooks skips novellas and matches the lists", () => {
	const books = listMainBooks([hc(3), hc(1), hc(1.5, true), hc(2)], lists, 7);
	assert.deepEqual(
		books.map((b) => [b.position, b.listedId, b.finished]),
		[
			[1, "a", true],
			[2, null, false],
			[3, "c", false],
		],
	);
	assert.equal(books[1].key, "new:2");
});

test("unfinished and missing books", () => {
	const books = listMainBooks([hc(1), hc(2), hc(3), hc(4)], lists, 7);
	assert.deepEqual(
		unfinishedBooks(books).map((b) => b.position),
		[2, 3, 4],
	);
	assert.deepEqual(
		missingBooks(books).map((b) => b.position),
		[2, 4],
	);
});

test("findSeriesLanguage uses a library book of the series", () => {
	assert.equal(findSeriesLanguage(lists, 7), "es");
	assert.equal(findSeriesLanguage(lists, 8), null);
	assert.equal(findSeriesLanguage(lists, null), null);
});
