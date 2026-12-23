import assert from "node:assert/strict";
import test from "node:test";

import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";
import type { SeriesBook } from "../types/series.types";
import { findSeriesBookInLists, getNextSeriesBook } from "./nextInSeries";

const seriesBook = (position: number, isNovella = false): SeriesBook => ({
	hardcoverBookId: position * 10,
	position,
	isNovella,
	title: `Book ${position}`,
	author: "Author",
	cover: null,
	releaseYear: null,
	rating: null,
	ratingCount: null,
});

const listed = (
	id: string,
	seriesId: number | null,
	seriesPosition: number | null,
): ReadingListBook => ({
	id,
	sourceBookId: id,
	title: id,
	author: "Author",
	cover: "",
	pages: 100,
	seriesName: "Series",
	seriesPosition,
	seriesCount: 5,
	seriesId,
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

test("finds the next main book and skips novellas", () => {
	const books = [
		seriesBook(1),
		seriesBook(1.5, true),
		seriesBook(2),
		seriesBook(3),
	];

	assert.equal(getNextSeriesBook(books, 1)?.position, 2);
	assert.equal(getNextSeriesBook(books, 2)?.position, 3);
});

test("finds the next book even when positions have gaps or are unordered", () => {
	const books = [seriesBook(4), seriesBook(2), seriesBook(1)];

	assert.equal(getNextSeriesBook(books, 2)?.position, 4);
});

test("has no next book at the end of the series", () => {
	assert.equal(getNextSeriesBook([seriesBook(1), seriesBook(2)], 2), null);
	assert.equal(getNextSeriesBook([], 1), null);
});

test("finds which list holds a book of the series", () => {
	const lists = {
		to_be_read: [listed("a", 7, 2), listed("other", 8, 2)],
		reading: [],
		finished: [listed("b", 7, 1)],
		did_not_finish: [],
	};

	assert.equal(findSeriesBookInLists(lists, 7, 2)?.list, "to_be_read");
	assert.equal(findSeriesBookInLists(lists, 7, 2)?.book.id, "a");
	assert.equal(findSeriesBookInLists(lists, 7, 3), null);
	assert.equal(findSeriesBookInLists(lists, 9, 2), null);
});
