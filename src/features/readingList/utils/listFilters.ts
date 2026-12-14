import type { ReadingListBook } from "../server/queries/getReadingListWithBooks";

export const BOOK_LENGTHS = ["short", "medium", "long"] as const;
export type BookLength = (typeof BOOK_LENGTHS)[number];

export const SERIES_FILTERS = ["standalone", "series"] as const;
export type SeriesFilter = (typeof SERIES_FILTERS)[number];

export type ListFilters = {
	/** All selected moods must match. */
	moods: string[];
	/** Matches the book's main genre (the one shown on its card). */
	genre: string | null;
	length: BookLength | null;
	series: SeriesFilter | null;
	language: string | null;
};

export const EMPTY_FILTERS: ListFilters = {
	moods: [],
	genre: null,
	length: null,
	series: null,
	language: null,
};

const SHORT_MAX_PAGES = 300;
const LONG_MIN_PAGES = 500;

export type FilterOption = { value: string; count: number };

/** Moods and genres come in mixed case ("Adventurous", "adventurous"). */
export function normalizeTag(tag: string) {
	return tag.trim().toLowerCase();
}

export function getBookLength(pages: number | null): BookLength | null {
	if (pages === null || pages <= 0) return null;
	if (pages < SHORT_MAX_PAGES) return "short";
	if (pages > LONG_MIN_PAGES) return "long";
	return "medium";
}

function tagsOf(tags: readonly string[]) {
	return new Set(tags.map(normalizeTag));
}

/** The first genre; Hardcover ranks genres by how many readers tagged them. */
export function getMainGenre(book: Pick<ReadingListBook, "genres">) {
	const genre = book.genres[0];
	return genre ? normalizeTag(genre) : null;
}

export function matchesFilters(book: ReadingListBook, filters: ListFilters) {
	const moods = tagsOf(book.moods);

	return (
		filters.moods.every((mood) => moods.has(mood)) &&
		(filters.genre === null || getMainGenre(book) === filters.genre) &&
		(filters.length === null || getBookLength(book.pages) === filters.length) &&
		(filters.series === null ||
			(filters.series === "series") === (book.seriesName !== null)) &&
		(filters.language === null || book.language === filters.language)
	);
}

export function filterBooks(
	books: readonly ReadingListBook[],
	filters: ListFilters,
) {
	return books.filter((book) => matchesFilters(book, filters));
}

export function countActiveFilters(filters: ListFilters) {
	return (
		filters.moods.length +
		Number(filters.genre !== null) +
		Number(filters.length !== null) +
		Number(filters.series !== null) +
		Number(filters.language !== null)
	);
}

/**
 * Most common tags among the books, with counts. Selected tags always stay
 * in the list so they can be turned off.
 */
export function topTags(
	books: readonly ReadingListBook[],
	pick: (book: ReadingListBook) => readonly string[],
	selected: readonly string[],
	limit: number,
): FilterOption[] {
	const counts = new Map<string, number>();

	for (const book of books) {
		for (const tag of tagsOf(pick(book))) {
			counts.set(tag, (counts.get(tag) ?? 0) + 1);
		}
	}

	const options = [...counts.entries()]
		.map(([value, count]) => ({ value, count }))
		.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
	const top = options.slice(0, limit);

	for (const value of selected) {
		if (!top.some((option) => option.value === value)) {
			top.push({ value, count: counts.get(value) ?? 0 });
		}
	}

	return top;
}

export function countBy<T extends string>(
	books: readonly ReadingListBook[],
	values: readonly T[],
	pick: (book: ReadingListBook) => T | null,
): Record<T, number> {
	const counts = Object.fromEntries(values.map((value) => [value, 0])) as Record<
		T,
		number
	>;

	for (const book of books) {
		const value = pick(book);
		if (value !== null && value in counts) counts[value]++;
	}

	return counts;
}
