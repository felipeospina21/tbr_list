import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";
import {
	getGenreBreakdown,
	getMoodBreakdown,
	sumPages,
	type TagShare,
} from "../../stats/utils/libraryStats";
import {
	type FinishedBook,
	filterByPeriod,
	getReadingTime,
	MONTH_LABELS,
	type TimedBook,
} from "../../stats/utils/readingActivity";

export type ReviewBook = {
	title: string;
	author: string;
	cover: string;
	pages: number;
};

export type YearReview = {
	year: number;
	booksFinished: number;
	pagesRead: number;
	longestBook: ReviewBook | null;
	shortestBook: ReviewBook | null;
	averagePages: number | null;
	topGenres: TagShare[];
	topMoods: TagShare[];
	topSeries: { name: string; count: number; covers: string[] } | null;
	topAuthor: { name: string; count: number; covers: string[] } | null;
	busiestMonth: {
		label: string;
		count: number;
		books: { title: string; cover: string }[];
	} | null;
	fastestRead: TimedBook | null;
	slowestRead: TimedBook | null;
	covers: string[];
};

const TOP_COUNT = 3;
const COVER_COUNT = 24;

/** Most frequent non-empty value. Ties go to the first one seen. */
function mostCommon(values: readonly (string | null)[]) {
	const counts = new Map<string, number>();
	for (const value of values) {
		if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
	}

	let best: { name: string; count: number } | null = null;
	for (const [name, count] of counts) {
		if (!best || count > best.count) best = { name, count };
	}
	return best;
}

function getBusiestMonth(items: readonly FinishedBook[]) {
	const months = MONTH_LABELS.map((label, month) => {
		const books = items
			.filter(({ finishedAt }) => finishedAt.getMonth() === month)
			.map(({ book }) => ({ title: book.title, cover: book.cover }));
		return { label, count: books.length, books };
	});

	let best: (typeof months)[number] | null = null;
	for (const entry of months) {
		if (entry.count > 0 && (!best || entry.count > best.count)) best = entry;
	}
	return best;
}

function toReviewBook(book: ReadingListBook | null): ReviewBook | null {
	if (!book?.pages) return null;
	const { title, author, cover, pages } = book;
	return { title, author, cover, pages };
}

/** Summarises the books finished in one year. */
export function buildYearReview(
	dated: readonly FinishedBook[],
	year: number,
): YearReview {
	const items = filterByPeriod(dated, { year, month: null });
	const books: ReadingListBook[] = items.map(({ book }) => book);

	const longest = books.reduce<ReadingListBook | null>(
		(best, book) => ((book.pages ?? 0) > (best?.pages ?? 0) ? book : best),
		null,
	);
	const shortest = books.reduce<ReadingListBook | null>(
		(best, book) =>
			book.pages && (!best?.pages || book.pages < best.pages) ? book : best,
		null,
	);
	const withPages = books.filter((book) => book.pages);
	const readingTime = getReadingTime(items);
	const series = mostCommon(books.map((book) => book.seriesName));
	const author = mostCommon(books.map((book) => book.author));

	return {
		year,
		booksFinished: books.length,
		pagesRead: sumPages(books),
		longestBook: toReviewBook(longest),
		// Skipped when it would be the same book as the longest one.
		shortestBook: shortest !== longest ? toReviewBook(shortest) : null,
		averagePages:
			withPages.length > 0
				? Math.round(sumPages(withPages) / withPages.length)
				: null,
		topGenres: getGenreBreakdown(books, TOP_COUNT),
		topMoods: getMoodBreakdown(books, TOP_COUNT),
		topSeries:
			series && series.count > 1
				? {
						...series,
						covers: books
							.filter((book) => book.seriesName === series.name && book.cover)
							.map((book) => book.cover),
					}
				: null,
		topAuthor:
			author && author.count > 1
				? {
						...author,
						covers: books
							.filter((book) => book.author === author.name && book.cover)
							.map((book) => book.cover),
					}
				: null,
		busiestMonth: getBusiestMonth(items),
		fastestRead: readingTime?.fastest ?? null,
		// Skipped when only one book has both dates.
		slowestRead:
			readingTime && readingTime.slowest !== readingTime.fastest
				? readingTime.slowest
				: null,
		covers: books
			.filter((book) => book.cover)
			.slice(0, COVER_COUNT)
			.map((book) => book.cover),
	};
}
