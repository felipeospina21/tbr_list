import assert from "node:assert/strict";
import test from "node:test";

import { formatDate } from "./formatDate";

test("formats day, month and year", () => {
	assert.equal(formatDate(new Date(2026, 2, 3, 12)), "3 Mar 2026");
	assert.equal(formatDate(new Date(2026, 8, 25, 12)), "25 Sep 2026");
});

test("can leave the year out", () => {
	assert.equal(formatDate(new Date(2026, 2, 3, 12), false), "3 Mar");
});
