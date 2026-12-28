import type { ReadingListBook } from "../../readingList/server/queries/getReadingListWithBooks";
import type { BooksByList } from "./libraryStats";

export type SeriesBook = {
	id: string;
	title: string;
	cover: string;
	position: number | null;
	type: string;
};

export type SeriesProgress = {
	books: SeriesBook[];
	key: string;
	name: string;
	finished: number;
	/** Size of the whole series, or the books we know of when it is unknown. */
	total: number;
};

function getSeriesKey(book: ReadingListBook) {
	if (book.seriesId !== null) return `id:${book.seriesId}`;
	return book.seriesName ? `name:${book.seriesName.toLowerCase()}` : null;
}

/**
 * Series you have started (a finished or in-progress book), unfinished ones
 * first and the closest to done at the top.
 */
export function buildSeriesProgress(
	lists: BooksByList,
	limit = Number.POSITIVE_INFINITY,
): SeriesProgress[] {
	const series = new Map<
		string,
		Omit<SeriesProgress, "books"> & {
			books: SeriesBook[];
			started: boolean;
			known: number;
		}
	>();

	for (const [type, books] of Object.entries(lists)) {
		for (const book of books) {
			const key = getSeriesKey(book);
			if (!key || !book.seriesName) continue;

			const entry = series.get(key) ?? {
				key,
				name: book.seriesName,
				finished: 0,
				total: 0,
				started: false,
				known: 0,
				books: [],
			};

			entry.books.push({
				id: book.id,
				title: book.title,
				cover: book.cover,
				position: book.seriesPosition,
				type,
			});

			entry.known += 1;
			entry.total = Math.max(entry.total, book.seriesCount ?? 0);
			if (type === "finished") entry.finished += 1;
			if (type === "finished" || type === "reading") entry.started = true;
			series.set(key, entry);
		}
	}

	return [...series.values()]
		.filter((entry) => entry.started)
		.map(({ key, name, finished, total, known, books }) => ({
			key,
			books: books.sort(
				(a, b) =>
					(a.position ?? Number.MAX_SAFE_INTEGER) -
						(b.position ?? Number.MAX_SAFE_INTEGER) ||
					a.title.localeCompare(b.title),
			),
			name,
			finished,
			total: Math.max(total, known),
		}))
		.sort((a, b) => {
			const aDone = a.finished >= a.total;
			const bDone = b.finished >= b.total;
			if (aDone !== bDone) return aDone ? 1 : -1;
			return (
				b.finished / b.total - a.finished / a.total ||
				a.name.localeCompare(b.name)
			);
		})
		.slice(0, limit);
}
