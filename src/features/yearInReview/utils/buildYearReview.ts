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
} from "../../stats/utils/readingActivity";

export type YearReview = {
	year: number;
	booksFinished: number;
	pagesRead: number;
	longestBook: { title: string; author: string; pages: number } | null;
	topGenres: TagShare[];
	topMoods: TagShare[];
	topSeries: { name: string; count: number } | null;
	topAuthor: { name: string; count: number } | null;
	busiestMonth: { label: string; count: number } | null;
	fastestRead: { title: string; days: number } | null;
	covers: string[];
};

const TOP_COUNT = 3;
const COVER_COUNT = 4;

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
	const counts = MONTH_LABELS.map((label, month) => ({
		label,
		count: items.filter(({ finishedAt }) => finishedAt.getMonth() === month)
			.length,
	}));

	let best: (typeof counts)[number] | null = null;
	for (const entry of counts) {
		if (entry.count > 0 && (!best || entry.count > best.count)) best = entry;
	}
	return best;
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
	const series = mostCommon(books.map((book) => book.seriesName));
	const author = mostCommon(books.map((book) => book.author));

	return {
		year,
		booksFinished: books.length,
		pagesRead: sumPages(books),
		longestBook: longest?.pages
			? { title: longest.title, author: longest.author, pages: longest.pages }
			: null,
		topGenres: getGenreBreakdown(books, TOP_COUNT),
		topMoods: getMoodBreakdown(books, TOP_COUNT),
		topSeries: series && series.count > 1 ? series : null,
		topAuthor: author && author.count > 1 ? author : null,
		busiestMonth: getBusiestMonth(items),
		fastestRead: getReadingTime(items)?.fastest ?? null,
		covers: books
			.filter((book) => book.cover)
			.slice(0, COVER_COUNT)
			.map((book) => book.cover),
	};
}
