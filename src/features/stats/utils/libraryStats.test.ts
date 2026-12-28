import assert from "node:assert/strict";
import test from "node:test";

import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";
import {
	type BooksByList,
	buildLibraryStats,
	filterListsByGenre,
	getGenreBreakdown,
	getMoodBreakdown,
	sumPages,
} from "./libraryStats";

const book = (
	id: string,
	extra: Partial<ReadingListBook>,
): ReadingListBook => ({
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
});

test("sumPages treats missing pages as zero", () => {
	assert.equal(sumPages([{ pages: 200 }, { pages: null }, { pages: 50 }]), 250);
});

test("getGenreBreakdown counts the main genre case-insensitively", () => {
	const books = [
		book("a", { genres: ["Fantasy", "Adventure"] }),
		book("b", { genres: ["fantasy"] }),
		book("c", { genres: ["Mystery"] }),
		book("d", { genres: [] }),
	];

	assert.deepEqual(getGenreBreakdown(books), [
		{ label: "fantasy", count: 2 },
		{ label: "mystery", count: 1 },
	]);
});

test("getMoodBreakdown counts each mood once per book", () => {
	const books = [
		book("a", { moods: ["Cozy", "cozy", "Dark"] }),
		book("b", { moods: ["cozy"] }),
	];

	assert.deepEqual(getMoodBreakdown(books), [
		{ label: "cozy", count: 2 },
		{ label: "dark", count: 1 },
	]);
});

test("getGenreBreakdown keeps only the top genres", () => {
	const books = ["a", "b", "c"].map((g) => book(g, { genres: [g] }));

	assert.equal(getGenreBreakdown(books, 2).length, 2);
});

test("buildLibraryStats totals every list", () => {
	const lists: BooksByList = {
		to_be_read: [book("a", { pages: 300, genres: ["Fantasy"] })],
		reading: [book("b", { genres: ["Fantasy"] })],
		finished: [book("c", { pages: 400 }), book("d", { pages: null })],
		did_not_finish: [],
	};

	const stats = buildLibraryStats(lists);

	assert.equal(stats.total, 4);
	assert.deepEqual(stats.counts, {
		to_be_read: 1,
		reading: 1,
		finished: 2,
		did_not_finish: 0,
	});
	assert.equal(stats.queuePages, 300);
});

test("filterListsByGenre keeps the matching main genre in every list", () => {
	const lists: BooksByList = {
		to_be_read: [
			book("a", { genres: ["Fantasy"] }),
			book("b", { genres: ["Horror"] }),
		],
		reading: [],
		finished: [book("c", { genres: ["fantasy", "Horror"] })],
		did_not_finish: [book("d", { genres: [] })],
	};

	const fantasy = filterListsByGenre(lists, "fantasy");
	assert.deepEqual(
		Object.values(fantasy).map((books) => books.map(({ id }) => id)),
		[["a"], [], ["c"], []],
	);
	assert.equal(filterListsByGenre(lists, null), lists);
});
