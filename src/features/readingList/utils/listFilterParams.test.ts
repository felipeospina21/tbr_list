import assert from "node:assert/strict";
import test from "node:test";
import {
	clearListFilters,
	parseListFilters,
	writeListFilters,
} from "./listFilterParams";
import { EMPTY_FILTERS } from "./listFilters";

test("round-trips filters through the URL and keeps other params", () => {
	const filters = {
		moods: ["dark", "tense"],
		genre: "fantasy",
		length: "short" as const,
		series: "series" as const,
		language: "es",
		finishedYear: 2025,
		finishedFrom: null,
		finishedTo: null,
	};
	const params = writeListFilters(
		new URLSearchParams("type=to_be_read"),
		filters,
	);

	assert.equal(params.get("type"), "to_be_read");
	assert.deepEqual(parseListFilters(params), filters);
	assert.equal(clearListFilters(params).toString(), "type=to_be_read");
});

test("ignores unknown or malformed values", () => {
	const params = new URLSearchParams(
		"mood=Dark&mood=dark&length=huge&series=maybe&lang=Spanish",
	);

	assert.deepEqual(parseListFilters(params), {
		...EMPTY_FILTERS,
		moods: ["dark"],
	});
});

test("round-trips a finished range", () => {
	const filters = {
		...EMPTY_FILTERS,
		finishedFrom: "2025-01-03",
		finishedTo: "2025-03-09",
	};
	const params = writeListFilters(new URLSearchParams(), filters);

	assert.equal(params.toString(), "from=2025-01-03&to=2025-03-09");
	assert.deepEqual(parseListFilters(params), filters);
	assert.deepEqual(parseListFilters(new URLSearchParams("to=2025-03-09")), {
		...EMPTY_FILTERS,
		finishedTo: "2025-03-09",
	});
});

test("ignores invalid finished values and resolves conflicts", () => {
	const parse = (query: string) => parseListFilters(new URLSearchParams(query));

	assert.deepEqual(parse("fy=25&from=2025-1-3&to=2025-02-30"), EMPTY_FILTERS);
	assert.deepEqual(parse("fy=20255"), EMPTY_FILTERS);
	assert.deepEqual(parse("fy=2025&from=2025-01-01"), {
		...EMPTY_FILTERS,
		finishedYear: 2025,
	});
	assert.deepEqual(parse("from=2025-05-01&to=2025-01-01"), {
		...EMPTY_FILTERS,
		finishedTo: "2025-01-01",
	});
});
