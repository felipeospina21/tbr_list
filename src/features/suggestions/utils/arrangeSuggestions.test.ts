import assert from "node:assert/strict";
import test from "node:test";

import type { Suggestion, SuggestionKind } from "../types/suggestions.types";
import { arrangeSuggestions } from "./arrangeSuggestions";

const item = (id: string, kind: SuggestionKind) => ({ id, kind }) as Suggestion;

const ids = (list: Suggestion[]) => list.map((entry) => entry.id);

const all = [
	item("a1", "author"),
	item("a2", "author"),
	item("a3", "author"),
	item("d1", "discovery"),
	item("d2", "discovery"),
	item("d3", "discovery"),
	item("d4", "discovery"),
];

test("follows the pattern: author, discovery, discovery, author, discovery", () => {
	assert.deepEqual(ids(arrangeSuggestions(all, 5)), [
		"a1",
		"d1",
		"d2",
		"a2",
		"d3",
	]);
});

test("a dismissed suggestion is replaced by the next of its kind", () => {
	const withoutD1 = all.filter((entry) => entry.id !== "d1");

	assert.deepEqual(ids(arrangeSuggestions(withoutD1, 5)), [
		"a1",
		"d2",
		"d3",
		"a2",
		"d4",
	]);
});

test("the other kind fills in when one runs out", () => {
	assert.deepEqual(
		ids(
			arrangeSuggestions([item("d1", "discovery"), item("d2", "discovery")], 5),
		),
		["d1", "d2"],
	);
	assert.deepEqual(
		ids(
			arrangeSuggestions(
				all.filter((entry) => entry.kind === "author"),
				5,
			),
		),
		["a1", "a2", "a3"],
	);
});

test("returns nothing for no suggestions", () => {
	assert.deepEqual(arrangeSuggestions([], 5), []);
});
