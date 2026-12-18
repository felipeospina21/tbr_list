import assert from "node:assert/strict";
import test from "node:test";

import type { SearchBook } from "../../search/types/search.types";
import { addSuggestedBook } from "./addSuggestedBook";

const input = { userId: "u1", title: "Hyperion", author: "Dan Simmons" };
const found = { title: "Hyperion", author: "Dan Simmons" } as SearchBook;

test("adds the matched book to the TBR list", async () => {
	let added: unknown;

	await addSuggestedBook(input, {
		searchFn: async () => ({ results: [found] }),
		addFn: (async (args: unknown) => {
			added = args;
			return {};
		}) as never,
	});

	assert.deepEqual(added, { userId: "u1", type: "to_be_read", book: found });
});

test("does not add anything when no result matches", async () => {
	let called = false;

	await assert.rejects(
		addSuggestedBook(input, {
			searchFn: async () => ({ results: [{ ...found, title: "Other" }] }),
			addFn: (async () => {
				called = true;
			}) as never,
		}),
		/Could not find/,
	);
	assert.equal(called, false);
});
