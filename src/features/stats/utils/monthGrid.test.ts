import assert from "node:assert/strict";
import test from "node:test";

import { getMonthGrid } from "./monthGrid";

test("starts weeks on Monday", () => {
	// 1 March 2026 is a Sunday: six empty cells before it.
	const grid = getMonthGrid(2026, 2);

	assert.deepEqual(grid[0], [null, null, null, null, null, null, 1]);
	assert.deepEqual(grid[1], [2, 3, 4, 5, 6, 7, 8]);
});

test("pads the last week and holds every day once", () => {
	const grid = getMonthGrid(2026, 2);
	const days = grid.flat().filter((day) => day !== null);

	assert.equal(days.length, 31);
	assert.equal(days[30], 31);
	assert.ok(grid.every((week) => week.length === 7));
});

test("handles a leap-year February", () => {
	const days = getMonthGrid(2028, 1)
		.flat()
		.filter((day) => day !== null);

	assert.equal(days.length, 29);
});
