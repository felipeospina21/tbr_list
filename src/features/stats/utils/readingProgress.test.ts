import assert from "node:assert/strict";
import test from "node:test";

import {
	describeProgress,
	FINISH_REMINDER_PERCENT,
	pageToPercent,
	parseProgress,
	percentToPage,
	shouldRemindToFinish,
} from "./readingProgress";

test("converts between pages and percent", () => {
	assert.equal(pageToPercent(200, 400), 50);
	assert.equal(percentToPage(50, 400), 200);
	assert.equal(percentToPage(pageToPercent(213, 400), 400), 213);
});

test("parses a percentage", () => {
	assert.deepEqual(parseProgress("42", "percent", null), { percent: 42 });
	assert.deepEqual(parseProgress(" 0 ", "percent", null), { percent: 0 });
	assert.deepEqual(parseProgress("100", "percent", null), { percent: 100 });
});

test("parses a page number into a percentage", () => {
	assert.deepEqual(parseProgress("100", "page", 400), { percent: 25 });
});

test("rejects values that make no sense", () => {
	for (const input of ["", "abc", "-5"]) {
		assert.ok("error" in parseProgress(input, "percent", 400), input);
	}
	assert.ok("error" in parseProgress("101", "percent", null));
	assert.ok("error" in parseProgress("401", "page", 400));
	assert.ok("error" in parseProgress("12.5", "page", 400));
	assert.ok("error" in parseProgress("10", "page", null));
});

test("reminds from the threshold up", () => {
	assert.equal(shouldRemindToFinish(null), false);
	assert.equal(shouldRemindToFinish(FINISH_REMINDER_PERCENT - 1), false);
	assert.equal(shouldRemindToFinish(FINISH_REMINDER_PERCENT), true);
	assert.equal(shouldRemindToFinish(100), true);
});

test("describes progress with and without a page count", () => {
	assert.equal(describeProgress(53.25, 400), "53% · page 213 of 400");
	assert.equal(describeProgress(53.25, null), "53%");
});
