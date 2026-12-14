import assert from "node:assert/strict";
import test from "node:test";

import type { HardcoverBookDocument } from "@/features/search/types/hardcover.types";
import {
	type BackfillCandidate,
	planHardcoverBackfill,
} from "./backfillHardcoverData";

const document: HardcoverBookDocument = {
	title: "Endymion",
	author_names: ["Dan Simmons"],
	moods: ["adventurous", "mysterious"],
	featured_series_position: 3,
	featured_series: {
		series: { id: 1049, name: "Hyperion Cantos", primary_books_count: 4 },
	},
};

const emptyBook: BackfillCandidate = {
	id: "b1",
	title: "Endymion",
	author: "Dan Simmons",
	isbn10: null,
	isbn13: null,
	seriesName: null,
	seriesPosition: null,
	seriesCount: null,
	seriesId: null,
	averageRating: null,
	ratingsCount: null,
	moods: [],
	genres: [],
};

test("fills missing series fields and moods", () => {
	const plan = planHardcoverBackfill(emptyBook, document);

	assert.deepEqual(plan.series, {
		seriesName: "Hyperion Cantos",
		seriesPosition: 3,
		seriesCount: 4,
		seriesId: 1049,
	});
	assert.deepEqual(plan.moods, ["adventurous", "mysterious"]);
	assert.deepEqual(plan.rating, {});
});

test("replaces a Google rating with Hardcover's", () => {
	const plan = planHardcoverBackfill(
		{ ...emptyBook, averageRating: 5, ratingsCount: 1 },
		{ ...document, rating: 4.1, ratings_count: 980 },
	);

	assert.deepEqual(plan.rating, { averageRating: 4.1, ratingsCount: 980 });
});

test("never overwrites existing series data or moods", () => {
	const plan = planHardcoverBackfill(
		{
			...emptyBook,
			seriesName: "Hyperion",
			seriesPosition: 3,
			seriesCount: 4,
			moods: ["existing"],
		},
		document,
	);

	assert.deepEqual(plan.series, { seriesId: 1049 });
});

test("refreshes a series count that has grown", () => {
	const plan = planHardcoverBackfill(
		{
			...emptyBook,
			seriesName: "Hyperion Cantos",
			seriesPosition: 3,
			seriesCount: 3,
			seriesId: 1049,
			moods: ["x"],
		},
		document,
	);

	assert.deepEqual(plan.series, { seriesCount: 4 });
	assert.deepEqual(plan.moods, []);
});

test("replaces Google's generic genres with Hardcover's ranked ones", () => {
	const plan = planHardcoverBackfill(
		{ ...emptyBook, genres: ["Fiction"] },
		{ ...document, genres: ["Fantasy", "Sci-fi", "Science Fiction"] },
	);

	assert.deepEqual(plan.genres, ["Fantasy", "Science Fiction"]);
});

test("leaves genres alone when already up to date", () => {
	const plan = planHardcoverBackfill(
		{ ...emptyBook, genres: ["Fantasy", "War"] },
		{ ...document, genres: ["Fantasy", "War"] },
	);

	assert.equal(plan.genres, null);
});
