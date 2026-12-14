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
	moods: [],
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
	assert.deepEqual(plan.moods, []);
});
