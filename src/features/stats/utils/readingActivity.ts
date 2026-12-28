import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";

/** A finished book with the dates it was started and finished. */
export type FinishedBook = {
	book: ReadingListBook;
	startedAt: Date | null;
	finishedAt: Date;
};

/** `month` is 0-11. A null year means all time; a month needs a year. */
export type Period = { year: number | null; month: number | null };

export const ALL_TIME: Period = { year: null, month: null };

export type Bucket = { label: string; count: number };

export type TimedBook = {
	title: string;
	author: string;
	cover: string;
	pages: number | null;
	days: number;
};

export type ReadingTime = {
	averageDays: number;
	fastest: TimedBook;
	slowest: TimedBook;
};

export type MonthStreaks = { current: number; longest: number };

export type ActivityEntry = {
	bookId: string;
	status: "reading" | "finished" | "did_not_finish";
	startedReadingAt: string | null;
	finishedAt: string | null;
	dnfAt: string | null;
	progressPercent: number | null;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

export const MONTH_LABELS = MONTHS;

/** Pairs the finished books with their dates. Books without a date are left out. */
export function joinFinishedBooks(
	books: readonly ReadingListBook[],
	activity: readonly ActivityEntry[],
): FinishedBook[] {
	const byId = new Map(books.map((book) => [book.id, book]));

	return activity.flatMap((entry) => {
		const book = byId.get(entry.bookId);
		if (!book || entry.status !== "finished" || !entry.finishedAt) return [];

		return [
			{
				book,
				startedAt: entry.startedReadingAt
					? new Date(entry.startedReadingAt)
					: null,
				finishedAt: new Date(entry.finishedAt),
			},
		];
	});
}

export function filterByPeriod(
	items: readonly FinishedBook[],
	period: Period,
): FinishedBook[] {
	return items.filter(({ finishedAt }) => {
		if (period.year !== null && finishedAt.getFullYear() !== period.year) {
			return false;
		}
		return period.month === null || finishedAt.getMonth() === period.month;
	});
}

/** Years with at least one finished book, newest first. */
export function getYears(items: readonly FinishedBook[]): number[] {
	const years = new Set(
		items.map(({ finishedAt }) => finishedAt.getFullYear()),
	);
	return [...years].sort((a, b) => b - a);
}

/**
 * Finished books per year for all time, or per month for a year.
 * Nothing for a single month: one bar says nothing.
 */
export function getFinishedBuckets(
	items: readonly FinishedBook[],
	period: Period,
): Bucket[] {
	if (period.month !== null) return [];

	if (period.year !== null) {
		const year = period.year;
		return MONTHS.map((label, month) => ({
			label,
			count: filterByPeriod(items, { year, month }).length,
		}));
	}

	const years = getYears(items);
	const newest = years[0];
	const oldest = years[years.length - 1];
	if (newest === undefined || oldest === undefined) return [];

	const buckets: Bucket[] = [];
	for (let year = oldest; year <= newest; year++) {
		buckets.push({
			label: String(year),
			count: filterByPeriod(items, { year, month: null }).length,
		});
	}
	return buckets;
}

/** Whole days between starting and finishing; at least 1. Null when a date is missing. */
export function getReadingDays({ startedAt, finishedAt }: FinishedBook) {
	if (!startedAt) return null;

	const ms = finishedAt.getTime() - startedAt.getTime();
	return ms < 0 ? null : Math.max(1, Math.round(ms / MS_PER_DAY));
}

/** Null when no finished book in the list has both dates. */
export function getReadingTime(
	items: readonly FinishedBook[],
): ReadingTime | null {
	const timed = items.flatMap((item) => {
		const days = getReadingDays(item);
		return days === null
			? []
			: [
					{
						title: item.book.title,
						author: item.book.author,
						cover: item.book.cover,
						pages: item.book.pages,
						days,
					},
				];
	});

	const first = timed[0];
	if (!first) return null;

	let fastest = first;
	let slowest = first;
	for (const entry of timed) {
		if (entry.days < fastest.days) fastest = entry;
		if (entry.days > slowest.days) slowest = entry;
	}

	return {
		averageDays: Math.round(
			timed.reduce((sum, entry) => sum + entry.days, 0) / timed.length,
		),
		fastest,
		slowest,
	};
}

function monthIndex(date: Date) {
	return date.getFullYear() * 12 + date.getMonth();
}

/**
 * Streaks of consecutive months with at least one finished book. The current
 * streak stays alive through the month after the last finished book, so it
 * does not reset on the 1st.
 */
export function getMonthStreaks(
	items: readonly FinishedBook[],
	now = new Date(),
): MonthStreaks {
	const months = [
		...new Set(items.map(({ finishedAt }) => monthIndex(finishedAt))),
	].sort((a, b) => a - b);

	let longest = 0;
	let run = 0;
	for (const [i, month] of months.entries()) {
		run = i > 0 && months[i - 1] === month - 1 ? run + 1 : 1;
		longest = Math.max(longest, run);
	}

	const last = months[months.length - 1];
	const isAlive = last !== undefined && monthIndex(now) - last <= 1;

	return { current: isAlive ? run : 0, longest };
}

/** Start dates of the books in progress, by book id. */
export function getStartDates(
	activity: readonly ActivityEntry[],
): Map<string, Date> {
	const dates = new Map<string, Date>();

	for (const entry of activity) {
		if (entry.status === "reading" && entry.startedReadingAt) {
			dates.set(entry.bookId, new Date(entry.startedReadingAt));
		}
	}

	return dates;
}

/** Whole days since a book was started; 0 on the same day. */
export function getDaysSince(start: Date, now = new Date()) {
	return Math.max(
		0,
		Math.floor((now.getTime() - start.getTime()) / MS_PER_DAY),
	);
}

/** How far into each book in progress, by book id. */
export function getProgressByBook(
	activity: readonly ActivityEntry[],
): Map<string, number> {
	const progress = new Map<string, number>();

	for (const entry of activity) {
		if (entry.status === "reading" && entry.progressPercent !== null) {
			progress.set(entry.bookId, entry.progressPercent);
		}
	}

	return progress;
}
