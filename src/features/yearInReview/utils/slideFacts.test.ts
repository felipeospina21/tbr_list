import assert from "node:assert/strict";
import test from "node:test";

import { compareToAverage, getPagesPerDay } from "./slideFacts";

test("compareToAverage describes longer, shorter, and similar books", () => {
	assert.equal(compareToAverage(630, 300), "2.1x your average length");
	assert.equal(compareToAverage(150, 300), "50% of your average length");
	assert.equal(compareToAverage(310, 300), "About your average length");
	assert.equal(compareToAverage(300, null), null);
});

test("getPagesPerDay rounds and needs a page count", () => {
	assert.equal(getPagesPerDay(500, 33), 15);
	assert.equal(getPagesPerDay(null, 3), null);
});
