import { toSeriesLanguage } from "@/features/series/api/useFetchSeries";
import type { SeriesBook } from "@/features/series/types/series.types";
import { findSeriesBookInLists } from "@/features/series/utils/nextInSeries";
import type { BooksByList } from "@/features/stats/utils/libraryStats";
import type { SeriesProgress } from "@/features/stats/utils/seriesProgress";

/** A book a series challenge can target. */
export type SeriesChallengeBook = {
	/** Stable chip key: the library book id, or `new:<position>`. */
	key: string;
	position: number | null;
	title: string;
	author: string;
	/** Library book id, null when the book is not in any list yet. */
	listedId: string | null;
	finished: boolean;
};

/** Series id from a `SeriesProgress.key`, null for names-only keys. */
export function parseSeriesId(key: string): number | null {
	const match = key.match(/^id:(\d+)$/);
	return match ? Number(match[1]) : null;
}

/** Main (integer position) books of a Hardcover series, matched to the lists. */
export function listMainBooks(
	books: readonly SeriesBook[],
	lists: BooksByList,
	seriesId: number,
): SeriesChallengeBook[] {
	const seen = new Set<number>();
	return books
		.filter((book) => !book.isNovella && Number.isInteger(book.position))
		.sort((a, b) => a.position - b.position)
		.filter((book) => !seen.has(book.position) && seen.add(book.position))
		.map((book) => {
			const found = findSeriesBookInLists(lists, seriesId, book.position);
			return {
				key: found ? found.book.id : `new:${book.position}`,
				position: book.position,
				title: found?.book.title ?? book.title,
				author: book.author,
				listedId: found ? found.book.id : null,
				finished: found?.list === "finished",
			};
		});
}

export const unfinishedBooks = (books: readonly SeriesChallengeBook[]) =>
	books.filter((book) => !book.finished);

export const missingBooks = (books: readonly SeriesChallengeBook[]) =>
	books.filter((book) => book.listedId === null);

/** Library-only fallback when the full series is not available. */
export function libraryBooks(entry: SeriesProgress): SeriesChallengeBook[] {
	return entry.books
		.filter((book) => book.type !== "finished")
		.map((book) => ({
			key: book.id,
			position: book.position,
			title: book.title,
			author: "",
			listedId: book.id,
			finished: false,
		}));
}

/** Language of a library book of the series, as Hardcover expects it. */
export function findSeriesLanguage(
	lists: BooksByList,
	seriesId: number | null,
): string | null {
	if (seriesId === null) return null;
	for (const books of Object.values(lists)) {
		for (const book of books) {
			const language =
				book.seriesId === seriesId && toSeriesLanguage(book.language);
			if (language) return language;
		}
	}
	return null;
}

export const bookLabel = (book: SeriesChallengeBook) =>
	book.position === null ? book.title : `${book.position}. ${book.title}`;
