import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";
import type { ReadingListType } from "../../readingList/types";
import {
	getMainGenre,
	normalizeTag,
} from "../../readingList/utils/listFilters";

export type BooksByList = Record<ReadingListType, readonly ReadingListBook[]>;

export type TagShare = { label: string; count: number };

export type LibraryStats = {
	total: number;
	counts: Record<ReadingListType, number>;
	queuePages: number;
};

export function sumPages(books: readonly Pick<ReadingListBook, "pages">[]) {
	return books.reduce((sum, book) => sum + (book.pages ?? 0), 0);
}

function countTags(
	books: readonly ReadingListBook[],
	pick: (book: ReadingListBook) => readonly string[],
	limit: number,
): TagShare[] {
	const counts = new Map<string, number>();

	for (const book of books) {
		for (const tag of new Set(pick(book).map(normalizeTag))) {
			counts.set(tag, (counts.get(tag) ?? 0) + 1);
		}
	}

	return [...counts]
		.map(([label, count]) => ({ label, count }))
		.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
		.slice(0, limit);
}

/** Books per main genre, biggest first. Books without genres are skipped. */
export function getGenreBreakdown(
	books: readonly ReadingListBook[],
	limit = Number.POSITIVE_INFINITY,
): TagShare[] {
	return countTags(
		books,
		(book) => {
			const genre = getMainGenre(book);
			return genre ? [genre] : [];
		},
		limit,
	);
}

/** Books per mood, biggest first. A book counts once for each of its moods. */
export function getMoodBreakdown(
	books: readonly ReadingListBook[],
	limit = Number.POSITIVE_INFINITY,
): TagShare[] {
	return countTags(books, (book) => book.moods, limit);
}

export function buildLibraryStats(lists: BooksByList): LibraryStats {
	const counts = {
		to_be_read: lists.to_be_read.length,
		reading: lists.reading.length,
		finished: lists.finished.length,
		did_not_finish: lists.did_not_finish.length,
	};

	return {
		total: Object.values(counts).reduce((sum, count) => sum + count, 0),
		counts,
		queuePages: sumPages(lists.to_be_read),
	};
}

/** Keeps only the books whose main genre matches. A null genre keeps everything. */
export function filterListsByGenre(
	lists: BooksByList,
	genre: string | null,
): BooksByList {
	if (genre === null) return lists;

	const keep = (books: readonly ReadingListBook[]) =>
		books.filter((book) => getMainGenre(book) === genre);

	return {
		to_be_read: keep(lists.to_be_read),
		reading: keep(lists.reading),
		finished: keep(lists.finished),
		did_not_finish: keep(lists.did_not_finish),
	};
}
