import assert from "node:assert/strict";
import test from "node:test";

import type { SearchBook } from "@/features/search/types/search.types";
import {
	type BookSearchQueryData,
	flattenSearchPages,
	getNextSearchStart,
} from "./useBookSearchData";

const page = (...ids: string[]): BookSearchQueryData => ({
	results: ids.map((id) => ({ sourceBookId: id }) as SearchBook),
});

test("getNextSearchStart moves on while pages come back full", () => {
	const first = page("a", "b", "c", "d", "e");
	assert.equal(getNextSearchStart(first, [first]), 5);
	assert.equal(getNextSearchStart(first, [first, first]), 10);
});

test("getNextSearchStart stops on a short page or at the cap", () => {
	const short = page("a", "b");
	assert.equal(getNextSearchStart(short, [short]), undefined);

	const full = page("a", "b", "c", "d", "e");
	assert.equal(getNextSearchStart(full, Array(10).fill(full)), undefined);
});

test("flattenSearchPages drops books an earlier page returned", () => {
	const ids = flattenSearchPages([page("a", "b"), page("b", "c")]).map(
		(book) => book.sourceBookId,
	);
	assert.deepEqual(ids, ["a", "b", "c"]);
});
