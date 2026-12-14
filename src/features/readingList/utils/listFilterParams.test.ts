import assert from "node:assert/strict";
import test from "node:test";

import { EMPTY_FILTERS } from "./listFilters";
import { clearListFilters, parseListFilters, writeListFilters } from "./listFilterParams";

test("round-trips filters through the URL and keeps other params", () => {
	const filters = {
		moods: ["dark", "tense"],
		genre: "fantasy",
		length: "short" as const,
		series: "series" as const,
		language: "es",
	};
	const params = writeListFilters(new URLSearchParams("type=to_be_read"), filters);

	assert.equal(params.get("type"), "to_be_read");
	assert.deepEqual(parseListFilters(params), filters);
	assert.equal(clearListFilters(params).toString(), "type=to_be_read");
});

test("ignores unknown or malformed values", () => {
	const params = new URLSearchParams(
		"mood=Dark&mood=dark&length=huge&series=maybe&lang=Spanish",
	);

	assert.deepEqual(parseListFilters(params), { ...EMPTY_FILTERS, moods: ["dark"] });
});
