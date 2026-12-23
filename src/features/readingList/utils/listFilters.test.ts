import assert from "node:assert/strict";
import test from "node:test";

import type { ReadingListBook } from "../server/queries/getReadingListWithBooks";
import {
	countActiveFilters,
	EMPTY_FILTERS,
	filterBooks,
	finishedYears,
	getBookLength,
	setFinishedBound,
	setFinishedYear,
	topTags,
} from "./listFilters";

const book = (
	id: string,
	extra: Partial<ReadingListBook>,
): ReadingListBook => ({
	id,
	sourceBookId: id,
	title: id,
	author: "Author",
	cover: "",
	pages: 400,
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

const books = [
	book("a", { moods: ["Dark", "tense"], genres: ["Fantasy"], pages: 250 }),
	book("b", {
		moods: ["dark"],
		genres: ["fantasy", "Horror"],
		seriesName: "S",
	}),
	book("c", {
		moods: ["hopeful"],
		pages: 700,
		language: "es",
		seriesName: "S",
	}),
];

test("matches moods case-insensitively and requires all of them", () => {
	const ids = (moods: string[]) =>
		filterBooks(books, { ...EMPTY_FILTERS, moods }).map((b) => b.id);

	assert.deepEqual(ids(["dark"]), ["a", "b"]);
	assert.deepEqual(ids(["dark", "tense"]), ["a"]);
});

test("matches only the main genre", () => {
	const withSecondary = [
		...books,
		book("d", { genres: ["Science Fiction", "Fantasy"] }),
	];
	const ids = (genre: string) =>
		filterBooks(withSecondary, { ...EMPTY_FILTERS, genre }).map((b) => b.id);

	assert.deepEqual(ids("fantasy"), ["a", "b"]);
	assert.deepEqual(ids("science fiction"), ["d"]);
	assert.deepEqual(ids("horror"), []);
});

test("combines groups", () => {
	const result = filterBooks(books, {
		...EMPTY_FILTERS,
		genre: "fantasy",
		series: "series",
	});

	assert.deepEqual(
		result.map((b) => b.id),
		["b"],
	);
	assert.deepEqual(
		filterBooks(books, { ...EMPTY_FILTERS, series: "standalone" }).map(
			(b) => b.id,
		),
		["a"],
	);
	assert.deepEqual(
		filterBooks(books, {
			...EMPTY_FILTERS,
			language: "es",
			length: "long",
		}).map((b) => b.id),
		["c"],
	);
});

test("buckets page counts", () => {
	assert.equal(getBookLength(250), "short");
	assert.equal(getBookLength(400), "medium");
	assert.equal(getBookLength(700), "long");
	assert.equal(getBookLength(null), null);
	assert.equal(getBookLength(0), null);
});

test("lists the most common tags and keeps selected ones", () => {
	assert.deepEqual(
		topTags(books, (b) => b.moods, [], 2),
		[
			{ value: "dark", count: 2 },
			{ value: "hopeful", count: 1 },
		],
	);
	assert.deepEqual(
		topTags(books, (b) => b.moods, ["cozy"], 1).map((o) => o.value),
		["dark", "cozy"],
	);
});

test("counts active filters", () => {
	assert.equal(countActiveFilters(EMPTY_FILTERS), 0);
	assert.equal(
		countActiveFilters({
			...EMPTY_FILTERS,
			moods: ["a", "b"],
			length: "short",
		}),
		3,
	);
});

const local = (y: number, m: number, d: number, h = 12) =>
	new Date(y, m - 1, d, h).toISOString();

const finished = [
	book("x", { finishedAt: local(2024, 12, 31, 23) }),
	book("y", { finishedAt: local(2025, 1, 3, 0) }),
	book("z", { finishedAt: local(2025, 3, 9, 23) }),
	book("n", {}),
];

test("matches finished year and never matches undated books", () => {
	const ids = (finishedYear: number) =>
		filterBooks(finished, { ...EMPTY_FILTERS, finishedYear }).map((b) => b.id);

	assert.deepEqual(ids(2025), ["y", "z"]);
	assert.deepEqual(ids(2024), ["x"]);
	assert.deepEqual(ids(2023), []);
	assert.deepEqual(finishedYears(finished), [2025, 2024]);
});

test("matches finished range inclusively by local day, open-ended allowed", () => {
	const ids = (finishedFrom: string | null, finishedTo: string | null) =>
		filterBooks(finished, { ...EMPTY_FILTERS, finishedFrom, finishedTo }).map(
			(b) => b.id,
		);

	assert.deepEqual(ids("2025-01-03", "2025-03-09"), ["y", "z"]);
	assert.deepEqual(ids("2025-01-04", null), ["z"]);
	assert.deepEqual(ids(null, "2024-12-31"), ["x"]);
	assert.deepEqual(ids("2025-03-09", "2025-03-09"), ["z"]);
});

test("year and range exclude each other and keep from <= to", () => {
	const withYear = { ...EMPTY_FILTERS, finishedYear: 2025 };
	const ranged = setFinishedBound(withYear, "finishedFrom", "2025-02-01");

	assert.equal(ranged.finishedYear, null);
	assert.deepEqual(setFinishedYear(ranged, 2024), {
		...EMPTY_FILTERS,
		finishedYear: 2024,
	});

	const to = setFinishedBound(ranged, "finishedTo", "2025-01-01");
	assert.deepEqual(
		[to.finishedFrom, to.finishedTo],
		["2025-01-01", "2025-01-01"],
	);
	const from = setFinishedBound(to, "finishedFrom", "2025-05-05");
	assert.deepEqual(
		[from.finishedFrom, from.finishedTo],
		["2025-05-05", "2025-05-05"],
	);
});

test("a finished year and a finished range each count once", () => {
	assert.equal(countActiveFilters({ ...EMPTY_FILTERS, finishedYear: 2025 }), 1);
	assert.equal(
		countActiveFilters({
			...EMPTY_FILTERS,
			finishedFrom: "2025-01-01",
			finishedTo: "2025-02-01",
		}),
		1,
	);
});
