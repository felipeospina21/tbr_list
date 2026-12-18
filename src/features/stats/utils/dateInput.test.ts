import assert from "node:assert/strict";
import test from "node:test";

import { fromDateInput, toDateInput } from "./dateInput";

test("round-trips a date through the input format", () => {
	const iso = fromDateInput("2026-03-09");

	assert.equal(toDateInput(iso), "2026-03-09");
});

test("saves a date at local noon", () => {
	assert.equal(new Date(fromDateInput("2026-03-09") ?? "").getHours(), 12);
});

test("an empty value has no date", () => {
	assert.equal(toDateInput(null), "");
	assert.equal(fromDateInput(""), null);
});
