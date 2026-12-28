import assert from "node:assert/strict";
import test from "node:test";

import { getPagesGained, getRemainingPages } from "./pagesRead";

test("getPagesGained turns a percent jump into pages", () => {
	assert.equal(getPagesGained(10, 20, 400), 40);
	assert.equal(getPagesGained(null, 25, 400), 100);
	assert.equal(getPagesGained(30, 20, 400), -40);
	assert.equal(getPagesGained(10, 20, null), null);
});

const day = (value: string) => new Date(`${value}T12:00:00Z`);

test("getRemainingPages subtracts the progress logged during the read", () => {
	const logged = [
		{ pages: 100, at: day("2026-03-02") },
		{ pages: 140, at: day("2026-03-05") },
	];

	assert.equal(getRemainingPages(400, logged, day("2026-03-01")), 160);
});

test("getRemainingPages counts a book without logged progress in full", () => {
	assert.equal(getRemainingPages(400, [], null), 400);
	assert.equal(getRemainingPages(null, [], null), 0);
});

test("getRemainingPages ignores progress from an earlier read", () => {
	const logged = [{ pages: 300, at: day("2025-01-05") }];

	assert.equal(getRemainingPages(400, logged, day("2026-03-01")), 400);
});

test("getRemainingPages subtracts progress logged after a backdated finish", () => {
	const logged = [{ pages: 100, at: day("2026-03-12") }];

	assert.equal(getRemainingPages(400, logged, day("2026-03-01")), 300);
});

test("getRemainingPages never goes below zero", () => {
	const logged = [{ pages: 450, at: day("2026-03-05") }];

	assert.equal(getRemainingPages(400, logged, day("2026-03-01")), 0);
});
