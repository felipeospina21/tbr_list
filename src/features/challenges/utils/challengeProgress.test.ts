import assert from "node:assert/strict";
import test from "node:test";

import {
	countCompletedSeries,
	formatDateRange,
	getChallengePercent,
	getChallengeStatus,
	getChallengeTitle,
	getPresetRange,
	getRangeBounds,
	getUnitLabel,
	validateRange,
} from "./challengeProgress";

test("rounds progress", () => {
	assert.equal(getChallengePercent(1, 3), 33);
});

test("caps at 100", () => {
	assert.equal(getChallengePercent(12, 10), 100);
});

test("handles a zero goal", () => {
	assert.equal(getChallengePercent(1, 0), 0);
});

test("week runs Monday to Sunday", () => {
	// Wednesday
	assert.deepEqual(getPresetRange("week", new Date("2026-05-13T10:00:00Z")), {
		startDate: "2026-05-11",
		endDate: "2026-05-17",
	});
	// Sunday belongs to the week that started the Monday before
	assert.deepEqual(getPresetRange("week", new Date("2026-05-17T23:59:00Z")), {
		startDate: "2026-05-11",
		endDate: "2026-05-17",
	});
	// Monday across a month boundary
	assert.deepEqual(getPresetRange("week", new Date("2026-06-01T00:00:00Z")), {
		startDate: "2026-06-01",
		endDate: "2026-06-07",
	});
});

test("month and year presets", () => {
	const now = new Date("2024-02-10T12:00:00Z");
	assert.deepEqual(getPresetRange("month", now), {
		startDate: "2024-02-01",
		endDate: "2024-02-29",
	});
	assert.deepEqual(getPresetRange("year", now), {
		startDate: "2024-01-01",
		endDate: "2024-12-31",
	});
});

test("validates custom ranges", () => {
	assert.equal(validateRange("2026-01-01", "2026-01-01"), null);
	assert.ok(validateRange("2026-02-01", "2026-01-01"));
	assert.ok(validateRange("2026-02-30", "2026-03-01"));
	assert.ok(validateRange("", "2026-03-01"));
	assert.equal(validateRange("2026-01-01", "2031-01-01"), null);
	assert.ok(validateRange("2026-01-01", "2031-01-02"));
});

test("range bounds include the whole end day", () => {
	const { from, to } = getRangeBounds("2026-01-01", "2026-01-02");
	assert.equal(from.toISOString(), "2026-01-01T00:00:00.000Z");
	assert.equal(to.toISOString(), "2026-01-03T00:00:00.000Z");
});

test("status", () => {
	const now = new Date("2026-05-13T00:00:00Z");
	assert.equal(
		getChallengeStatus({ endDate: "2026-12-31", goal: 3, progress: 3 }, now),
		"completed",
	);
	assert.equal(
		getChallengeStatus({ endDate: "2026-05-13", goal: 3, progress: 1 }, now),
		"active",
	);
	assert.equal(
		getChallengeStatus({ endDate: "2026-05-12", goal: 3, progress: 1 }, now),
		"past",
	);
});

test("titles and units", () => {
	assert.equal(getChallengeTitle("books", 20, null), "Read 20 books");
	assert.equal(getChallengeTitle("books", 1, null), "Read 1 book");
	assert.equal(getChallengeTitle("pages", 5000, null), "Read 5,000 pages");
	assert.equal(getChallengeTitle("series", 3, null), "Finish 3 series");
	assert.equal(
		getChallengeTitle("author", 5, "Brandon Sanderson"),
		"Read 5 books by Brandon Sanderson",
	);
	assert.equal(
		getChallengeTitle("genre", 4, "fantasy"),
		"Read 4 fantasy books",
	);
	assert.equal(getUnitLabel("pages", 1), "page");
	assert.equal(getUnitLabel("series", 1), "series");
});

test("formats date ranges", () => {
	assert.equal(
		formatDateRange("2026-01-01", "2026-12-31"),
		"Jan 1 - Dec 31, 2026",
	);
	assert.equal(
		formatDateRange("2025-12-29", "2026-01-04"),
		"Dec 29, 2025 - Jan 4, 2026",
	);
});

test("counts series finished inside the range", () => {
	const row = (
		bookId: string,
		finishedAt: string | null,
		status = "finished",
	) => ({
		bookId,
		seriesId: 1,
		seriesName: "Saga",
		seriesCount: 2,
		status,
		finishedAt: finishedAt ? new Date(finishedAt) : null,
	});
	const { from, to } = getRangeBounds("2026-01-01", "2026-12-31");

	assert.equal(
		countCompletedSeries(
			[row("a", "2026-02-01T00:00:00Z"), row("b", "2026-03-01T00:00:00Z")],
			from,
			to,
		),
		1,
	);
	// Last book finished after the range
	assert.equal(
		countCompletedSeries(
			[row("a", "2026-02-01T00:00:00Z"), row("b", "2027-01-01T00:00:00Z")],
			from,
			to,
		),
		0,
	);
	// One book still unread
	assert.equal(
		countCompletedSeries(
			[row("a", "2026-02-01T00:00:00Z"), row("b", null, "to_be_read")],
			from,
			to,
		),
		0,
	);
});
