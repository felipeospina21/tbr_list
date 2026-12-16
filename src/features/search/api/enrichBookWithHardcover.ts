import { normalizeIsbn } from "@/lib/book";
import { normalizeGenres } from "@/lib/genres";
import { normalizeMoods } from "@/lib/moods";
import { HARDCOVER_API_KEY } from "../constants";
import { HardcoverBookDocument } from "../types/hardcover.types";
import { SearchBook } from "../types/search.types";
import { searchHardcoverDocuments } from "./searchHardcoverDocuments";

type SearchFn = (query: string) => Promise<HardcoverBookDocument[]>;

type MatchableBook = Pick<SearchBook, "title" | "author" | "isbn10" | "isbn13">;
type EnrichableFields = Pick<
	SearchBook,
	| "moods"
	| "genres"
	| "seriesName"
	| "seriesPosition"
	| "seriesCount"
	| "seriesId"
	| "averageRating"
	| "ratingsCount"
>;

// Lowercase, strip accents and punctuation so "Império" matches "imperio".
function normalizeText(value: string) {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

// Hardcover supplies what Google Books lacks (moods, series) and the
// rating, which covers every edition instead of one Google volume.
export function shouldEnrichWithHardcover(book: SearchBook) {
	return book.source === "google-books";
}

function hardcoverRating(document: HardcoverBookDocument) {
	const { rating, ratings_count: count } = document;

	return typeof rating === "number" && rating > 0
		? {
				averageRating: rating,
				ratingsCount: typeof count === "number" && count > 0 ? count : null,
			}
		: {};
}

function matchesIsbn(book: MatchableBook, document: HardcoverBookDocument) {
	const isbns = new Set((document.isbns ?? []).map(normalizeIsbn));
	return (
		(book.isbn13 !== null && isbns.has(book.isbn13)) ||
		(book.isbn10 !== null && isbns.has(book.isbn10))
	);
}

function matchesTitleAndAuthor(
	book: MatchableBook,
	document: HardcoverBookDocument,
) {
	const author = normalizeText(book.author);
	const title = normalizeText(book.title);
	const titles = [document.title, ...(document.alternative_titles ?? [])];

	return (
		(document.author_names ?? []).some((name) => normalizeText(name) === author) &&
		titles.some((candidate) => candidate && normalizeText(candidate) === title)
	);
}

export function findHardcoverMatch(
	book: MatchableBook,
	documents: readonly HardcoverBookDocument[],
) {
	return (
		documents.find((document) => matchesIsbn(book, document)) ??
		documents.find((document) => matchesTitleAndAuthor(book, document)) ??
		null
	);
}

// Fills the fields the book is missing. Hardcover's rating, when it has
// one, replaces Google's.
export function mergeHardcoverData<T extends EnrichableFields>(
	book: T,
	document: HardcoverBookDocument,
): T {
	const moods = normalizeMoods(document.moods);
	const genres = normalizeGenres(document.genres);

	return {
		...book,
		moods: book.moods.length > 0 ? book.moods : moods,
		// Hardcover genres are ranked by reader tags; Google categories are
		// usually just "Fiction".
		genres: genres.length > 0 ? genres : book.genres,
		seriesName:
			book.seriesName ??
			document.featured_series?.series?.name?.trim() ??
			document.series_names?.[0]?.trim() ??
			null,
		seriesPosition:
			book.seriesPosition ??
			document.featured_series_position ??
			document.featured_series?.position ??
			null,
		seriesCount:
			book.seriesCount ??
			document.featured_series?.series?.primary_books_count ??
			null,
		seriesId: book.seriesId ?? document.featured_series?.series?.id ?? null,
		...hardcoverRating(document),
	};
}

export async function enrichBookWithHardcover(
	book: SearchBook,
	searchFn: SearchFn = searchHardcoverDocuments,
) {
	if (!shouldEnrichWithHardcover(book)) {
		return book;
	}

	if (searchFn === searchHardcoverDocuments && !HARDCOVER_API_KEY?.trim()) {
		return book;
	}

	try {
		const documents = await searchFn(`${book.title} ${book.author}`.trim());
		const match = findHardcoverMatch(book, documents);

		return match ? mergeHardcoverData(book, match) : book;
	} catch (error) {
		console.warn("Hardcover enrichment failed", error);
		return book;
	}
}
