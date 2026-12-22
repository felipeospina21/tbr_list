import assert from "node:assert/strict";
import test from "node:test";

import { spreadPastReads, spreadYear } from "./spreadPastReads";

const now = new Date("2026-06-15T10:00:00Z");
const unpinned = (n: number) => Array.from({ length: n }, () => ({}));
const monthsOf = (slots: { month: number }[]) => slots.map((s) => s.month);

test("20 books fill months 1-12 then January-August", () => {
	assert.deepEqual(
		monthsOf(spreadYear(2020, unpinned(20), now)),
		[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8],
	);
});

test("8 books go to January-August", () => {
	assert.deepEqual(
		monthsOf(spreadYear(2020, unpinned(8), now)),
		[1, 2, 3, 4, 5, 6, 7, 8],
	);
});

test("pinned books keep their month and others fill around them", () => {
	const slots = spreadYear(2020, [{}, { month: 1 }, {}, {}], now);

	assert.deepEqual(monthsOf(slots), [2, 1, 3, 4]);
});

test("dates are 12:00 UTC, started 10 days before, with varied days", () => {
	const slots = spreadYear(2020, unpinned(14), now);

	assert.equal(slots[0]?.finishedAt.toISOString(), "2020-01-05T12:00:00.000Z");
	assert.equal(
		slots[0]?.startedReadingAt.toISOString(),
		"2019-12-26T12:00:00.000Z",
	);
	assert.equal(slots[12]?.finishedAt.toISOString(), "2020-01-12T12:00:00.000Z");
	assert.equal(slots[13]?.finishedAt.toISOString(), "2020-02-12T12:00:00.000Z");
});

test("several books in one month get different days", () => {
	const slots = spreadYear(
		2020,
		[{ month: 4 }, { month: 4 }, { month: 4 }],
		now,
	);

	assert.equal(new Set(slots.map((s) => s.finishedAt.getTime())).size, 3);
});

test("current year never goes past now", () => {
	const slots = spreadYear(2026, [...unpinned(14), { month: 12 }], now);

	for (const slot of slots) assert.ok(slot.finishedAt <= now);
	assert.ok(slots.every((slot) => slot.month <= 6));
	assert.equal(slots[14]?.month, 6);
});

test("spreadPastReads groups by year and keeps input order", () => {
	const slots = spreadPastReads(
		[{ year: 2020 }, { year: 2021 }, { year: 2020 }],
		now,
	);

	assert.deepEqual(monthsOf(slots), [1, 1, 2]);
	assert.deepEqual(
		slots.map((s) => s.index),
		[0, 1, 2],
	);
});
