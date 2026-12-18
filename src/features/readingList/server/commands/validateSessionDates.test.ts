import assert from "node:assert/strict";
import test from "node:test";

import { validateSessionDates } from "./validateSessionDates";

const now = new Date("2026-03-10T12:00:00Z");
const day = (d: number) =>
	new Date(`2026-03-${String(d).padStart(2, "0")}T12:00:00Z`);

test("accepts a start before the finish", () => {
	assert.equal(
		validateSessionDates({
			status: "finished",
			startedReadingAt: day(2),
			endedAt: day(8),
			now,
		}),
		null,
	);
});

test("accepts a book finished without a start date", () => {
	assert.equal(
		validateSessionDates({
			status: "finished",
			startedReadingAt: null,
			endedAt: day(8),
			now,
		}),
		null,
	);
});

test("rejects a start after the end", () => {
	assert.match(
		validateSessionDates({
			status: "did_not_finish",
			startedReadingAt: day(9),
			endedAt: day(3),
			now,
		}) ?? "",
		/on or before/,
	);
});

test("rejects a finished book without a finish date", () => {
	assert.match(
		validateSessionDates({
			status: "finished",
			startedReadingAt: day(2),
			endedAt: null,
			now,
		}) ?? "",
		/finish date/,
	);
});

test("rejects dates well in the future", () => {
	assert.match(
		validateSessionDates({
			status: "reading",
			startedReadingAt: day(20),
			endedAt: null,
			now,
		}) ?? "",
		/future/,
	);
});

test("allows a start date up to a day ahead", () => {
	assert.equal(
		validateSessionDates({
			status: "reading",
			startedReadingAt: new Date("2026-03-11T08:00:00Z"),
			endedAt: null,
			now,
		}),
		null,
	);
});

test("rejects dates for books in the TBR list", () => {
	assert.match(
		validateSessionDates({
			status: "to_be_read",
			startedReadingAt: day(2),
			endedAt: null,
			now,
		}) ?? "",
		/no reading dates/,
	);
});
