import assert from "node:assert/strict";
import test from "node:test";

import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";
import {
	ALL_TIME,
	type FinishedBook,
	filterByPeriod,
	getDaysSince,
	getFinishedBuckets,
	getMonthStreaks,
	getProgressByBook,
	getReadingDays,
	getReadingTime,
	getStartDates,
	getYears,
	joinFinishedBooks,
} from "./readingActivity";

const makeBook = (id: string): ReadingListBook => ({
	id,
	sourceBookId: id,
	title: id,
	author: "Author",
	cover: "",
	pages: 100,
	seriesName: null,
	seriesPosition: null,
	seriesCount: null,
	seriesId: null,
	language: "en",
	position: 1,
	genres: [],
	moods: [],
	description: "",
	publisher: null,
	publisherYear: null,
	isbn10: null,
	isbn13: null,
	canonicalId: 1,
	rating: null,
	ratingCount: null,
	finishedAt: null,
});

// Local-time dates, since the stats group by the reader's calendar.
const finished = (
	id: string,
	end: [number, number, number],
	start?: [number, number, number],
): FinishedBook => ({
	book: makeBook(id),
	startedAt: start ? new Date(start[0], start[1], start[2]) : null,
	finishedAt: new Date(end[0], end[1], end[2]),
});

test("joinFinishedBooks drops activity for books not in the list", () => {
	const result = joinFinishedBooks(
		[makeBook("a")],
		[
			{
				bookId: "a",
				status: "finished",
				startedReadingAt: null,
				finishedAt: "2026-03-01T12:00:00Z",
				dnfAt: null,
				progressPercent: null,
			},
			{
				bookId: "x",
				status: "finished",
				startedReadingAt: null,
				finishedAt: "2026-03-02T12:00:00Z",
				dnfAt: null,
				progressPercent: null,
			},
		],
	);

	assert.equal(result.length, 1);
	assert.equal(result[0]?.book.id, "a");
});

test("filterByPeriod narrows by year and month", () => {
	const items = [
		finished("a", [2025, 11, 20]),
		finished("b", [2026, 0, 5]),
		finished("c", [2026, 2, 5]),
	];

	assert.equal(filterByPeriod(items, ALL_TIME).length, 3);
	assert.equal(filterByPeriod(items, { year: 2026, month: null }).length, 2);
	assert.equal(filterByPeriod(items, { year: 2026, month: 2 }).length, 1);
});

test("getYears lists years newest first", () => {
	const items = [finished("a", [2024, 0, 1]), finished("b", [2026, 0, 1])];

	assert.deepEqual(getYears(items), [2026, 2024]);
});

test("getFinishedBuckets groups by year, filling gaps, or by month", () => {
	const items = [
		finished("a", [2024, 0, 1]),
		finished("b", [2026, 0, 1]),
		finished("c", [2026, 0, 9]),
	];

	assert.deepEqual(getFinishedBuckets(items, ALL_TIME), [
		{ label: "2024", count: 1 },
		{ label: "2025", count: 0 },
		{ label: "2026", count: 2 },
	]);

	const months = getFinishedBuckets(items, { year: 2026, month: null });
	assert.equal(months.length, 12);
	assert.deepEqual(months[0], { label: "Jan", count: 2 });

	assert.deepEqual(getFinishedBuckets(items, { year: 2026, month: 0 }), []);
});

test("getReadingDays needs a start date and counts at least one day", () => {
	assert.equal(getReadingDays(finished("a", [2026, 0, 10])), null);
	assert.equal(getReadingDays(finished("a", [2026, 0, 10], [2026, 0, 10])), 1);
	assert.equal(getReadingDays(finished("a", [2026, 0, 10], [2026, 0, 3])), 7);
	assert.equal(
		getReadingDays(finished("a", [2026, 0, 3], [2026, 0, 10])),
		null,
	);
});

test("getReadingTime averages and finds the fastest and slowest book", () => {
	const result = getReadingTime([
		finished("quick", [2026, 0, 3], [2026, 0, 1]),
		finished("slow", [2026, 0, 20], [2026, 0, 10]),
		finished("undated", [2026, 0, 20]),
	]);

	assert.deepEqual(result, {
		averageDays: 6,
		fastest: {
			title: "quick",
			author: "Author",
			cover: "",
			pages: 100,
			days: 2,
		},
		slowest: {
			title: "slow",
			author: "Author",
			cover: "",
			pages: 100,
			days: 10,
		},
	});
	assert.equal(getReadingTime([finished("a", [2026, 0, 1])]), null);
});

test("getMonthStreaks finds the longest run and the current one", () => {
	const items = [
		finished("a", [2025, 9, 1]),
		finished("b", [2025, 10, 1]),
		finished("c", [2025, 11, 1]),
		finished("d", [2026, 1, 1]),
		finished("e", [2026, 2, 1]),
	];

	assert.deepEqual(getMonthStreaks(items, new Date(2026, 2, 15)), {
		current: 2,
		longest: 3,
	});
});

test("getMonthStreaks keeps the streak alive the month after the last book", () => {
	const items = [finished("a", [2026, 1, 1]), finished("b", [2026, 2, 1])];

	assert.equal(getMonthStreaks(items, new Date(2026, 3, 1)).current, 2);
	assert.equal(getMonthStreaks(items, new Date(2026, 4, 1)).current, 0);
	assert.deepEqual(getMonthStreaks([], new Date(2026, 4, 1)), {
		current: 0,
		longest: 0,
	});
});

test("joinFinishedBooks ignores books still being read", () => {
	const result = joinFinishedBooks(
		[makeBook("a")],
		[
			{
				bookId: "a",
				status: "reading",
				startedReadingAt: "2026-03-01T12:00:00Z",
				finishedAt: null,
				dnfAt: null,
				progressPercent: null,
			},
		],
	);

	assert.deepEqual(result, []);
});

test("getStartDates keeps only books still being read", () => {
	const dates = getStartDates([
		{
			bookId: "a",
			status: "reading",
			startedReadingAt: "2026-03-01T12:00:00Z",
			finishedAt: null,
			dnfAt: null,
			progressPercent: null,
		},
		{
			bookId: "b",
			status: "finished",
			startedReadingAt: "2026-03-01T12:00:00Z",
			finishedAt: "2026-03-05T12:00:00Z",
			dnfAt: null,
			progressPercent: null,
		},
		{
			bookId: "c",
			status: "did_not_finish",
			startedReadingAt: "2026-03-01T12:00:00Z",
			finishedAt: null,
			dnfAt: "2026-03-05T12:00:00Z",
			progressPercent: 40,
		},
		{
			bookId: "d",
			status: "reading",
			startedReadingAt: null,
			finishedAt: null,
			dnfAt: null,
			progressPercent: null,
		},
	]);

	assert.deepEqual([...dates.keys()], ["a"]);
});

test("getDaysSince counts whole days and never goes negative", () => {
	const start = new Date(2026, 2, 1, 12);

	assert.equal(getDaysSince(start, new Date(2026, 2, 1, 20)), 0);
	assert.equal(getDaysSince(start, new Date(2026, 2, 13, 12)), 12);
	assert.equal(getDaysSince(start, new Date(2026, 1, 1)), 0);
});

test("getProgressByBook keeps progress of books being read only", () => {
	const progress = getProgressByBook([
		{
			bookId: "a",
			status: "reading",
			startedReadingAt: null,
			finishedAt: null,
			dnfAt: null,
			progressPercent: 62,
		},
		{
			bookId: "b",
			status: "reading",
			startedReadingAt: null,
			finishedAt: null,
			dnfAt: null,
			progressPercent: null,
		},
		{
			bookId: "c",
			status: "finished",
			startedReadingAt: null,
			finishedAt: "2026-03-05T12:00:00Z",
			dnfAt: null,
			progressPercent: 100,
		},
	]);

	assert.deepEqual([...progress], [["a", 62]]);
});
