import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";
import type { ReadingListType } from "../../readingList/types";
import type { SeriesBook } from "../types/series.types";

/** The next main book after `position`; novellas are skipped. Null at the end. */
export function getNextSeriesBook(
	books: readonly SeriesBook[],
	position: number,
): SeriesBook | null {
	let next: SeriesBook | null = null;

	for (const book of books) {
		if (book.isNovella || book.position <= position) continue;
		if (!next || book.position < next.position) next = book;
	}

	return next;
}

export type ListedBook = { list: ReadingListType; book: ReadingListBook };

/** Where a book of the series is in the reader's lists, if anywhere. */
export function findSeriesBookInLists(
	lists: Record<ReadingListType, readonly ReadingListBook[]>,
	seriesId: number,
	position: number,
): ListedBook | null {
	for (const [list, books] of Object.entries(lists)) {
		const book = books.find(
			(item) => item.seriesId === seriesId && item.seriesPosition === position,
		);
		if (book) return { list: list as ReadingListType, book };
	}

	return null;
}
