import assert from "node:assert/strict";
import test from "node:test";

import type { Signal, TasteProfile } from "../types/suggestions.types";
import { buildSearches } from "./buildSearches";

const signals = (...entries: [string, number][]) =>
	new Map<string, Signal>(
		entries.map(([tag, weight]) => [tag, { weight, because: "X" }]),
	);

test("searches genre and mood pairs, then the favourite authors", () => {
	const profile: TasteProfile = {
		sources: [],
		genres: signals(["fantasy", 3], ["mystery", 2]),
		moods: signals(["dark", 3], ["cozy", 1]),
		authors: signals(["jane doe", 2]),
	};

	const searches = buildSearches(profile);

	assert.deepEqual(
		searches.map((search) => search.query),
		["fantasy dark", "fantasy cozy", "mystery dark", "jane doe"],
	);
	assert.equal(searches[0]?.fields, "genres,moods");
	assert.equal(searches[3]?.fields, "author_names");
});

test("makes no searches for an empty profile", () => {
	assert.deepEqual(
		buildSearches({
			sources: [],
			genres: new Map(),
			moods: new Map(),
			authors: new Map(),
		}),
		[],
	);
});

test("never runs more searches than the limit", () => {
	const profile: TasteProfile = {
		sources: [],
		genres: signals(["a", 3], ["b", 2]),
		moods: signals(["c", 3], ["d", 1]),
		authors: signals(["e", 2], ["f", 1]),
	};

	assert.equal(buildSearches(profile).length, 5);
});
