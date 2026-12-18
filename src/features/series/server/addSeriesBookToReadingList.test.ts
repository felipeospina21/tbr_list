import assert from "node:assert/strict";
import test from "node:test";

import type { SearchBook } from "../../search/types/search.types";
import { addSeriesBookToReadingList } from "./addSeriesBookToReadingList";

const input = {
	userId: "u1",
	seriesId: 7,
	seriesName: "Wheel of Time",
	position: 3,
	title: "The Dragon Reborn",
	author: "Robert Jordan",
	language: "en" as const,
	type: "to_be_read" as const,
};

const found = {
	title: "The Dragon Reborn",
	author: "Robert Jordan",
	seriesId: null,
	seriesName: null,
	seriesPosition: null,
} as SearchBook;

test("adds the matched book with the series link", async () => {
	let added: unknown;

	await addSeriesBookToReadingList(input, {
		searchFn: async () => ({ results: [found] }),
		addFn: (async (args: unknown) => {
			added = args;
			return {};
		}) as never,
	});

	assert.deepEqual(added, {
		userId: "u1",
		type: "to_be_read",
		book: {
			...found,
			seriesId: 7,
			seriesName: "Wheel of Time",
			seriesPosition: 3,
		},
	});
});

test("fails without adding when nothing matches", async () => {
	let called = false;

	await assert.rejects(
		addSeriesBookToReadingList(input, {
			searchFn: async () => ({ results: [{ ...found, title: "Other" }] }),
			addFn: (async () => {
				called = true;
			}) as never,
		}),
		/Could not find/,
	);
	assert.equal(called, false);
});
