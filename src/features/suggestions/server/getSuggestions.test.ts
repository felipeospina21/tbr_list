import assert from "node:assert/strict";
import test from "node:test";

import type { HardcoverBookDocument } from "../../search/types/hardcover.types";
import type { LibraryRow } from "../types/suggestions.types";
import { getSuggestions } from "./getSuggestions";

const finished: LibraryRow = {
	id: "1",
	title: "Dune",
	author: "Frank Herbert",
	seriesName: null,
	list: "finished",
	position: 1,
	finishedAt: new Date(2026, 0, 5),
	genres: ["fantasy"],
	moods: ["adventurous"],
};

const document = (
	id: number,
	title: string,
	extra: Partial<HardcoverBookDocument> = {},
): HardcoverBookDocument => ({
	id,
	title,
	author_names: ["Someone"],
	genres: ["fantasy"],
	moods: ["adventurous"],
	rating: 4.2,
	ratings_count: 900,
	...extra,
});

test("suggests unread matches and skips owned books", async () => {
	const result = await getSuggestions("u1", {
		delayMs: 0,
		getDismissedFn: async () => new Set<string>(),
		getRowsFn: async () => [finished],
		searchFn: async () => [document(1, "Dune"), document(2, "Hyperion")],
	});

	assert.deepEqual(
		result.map((item) => item.title),
		["Hyperion"],
	);
});

test("keeps going when a search fails", async () => {
	let calls = 0;

	const result = await getSuggestions("u1", {
		delayMs: 0,
		getDismissedFn: async () => new Set<string>(),
		getRowsFn: async () => [finished],
		searchFn: async () => {
			calls += 1;
			if (calls === 1) throw new Error("rate limited");
			return [document(2, "Hyperion")];
		},
	});

	assert.ok(calls > 1);
	assert.equal(result[0]?.title, "Hyperion");
});

test("suggests nothing without any taste to go on", async () => {
	let searched = false;

	const result = await getSuggestions("u1", {
		delayMs: 0,
		getDismissedFn: async () => new Set<string>(),
		getRowsFn: async () => [],
		searchFn: async () => {
			searched = true;
			return [];
		},
	});

	assert.deepEqual(result, []);
	assert.equal(searched, false);
});

test("leaves out suggestions the reader is not interested in", async () => {
	const result = await getSuggestions("u1", {
		delayMs: 0,
		getRowsFn: async () => [finished],
		getDismissedFn: async () => new Set(["2"]),
		searchFn: async () => [document(2, "Hyperion"), document(3, "Ilium")],
	});

	assert.deepEqual(
		result.map((item) => item.title),
		["Ilium"],
	);
});

test("fails when every search fails, instead of returning an empty list", async () => {
	await assert.rejects(
		getSuggestions("u1", {
			delayMs: 0,
			getRowsFn: async () => [finished],
			getDismissedFn: async () => new Set<string>(),
			searchFn: async () => {
				throw new Error("rate limited");
			},
		}),
		/temporarily unavailable/,
	);
});
