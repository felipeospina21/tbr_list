import { normalizeIsbn, normalizeSubjects } from "@/lib/book";
import { HARDCOVER_API_KEY } from "../constants";
import { HardcoverBookDocument } from "../types/hardcover.types";
import { SearchBook } from "../types/search.types";
import { searchHardcoverDocuments } from "./searchHardcoverDocuments";

type SearchFn = (query: string) => Promise<HardcoverBookDocument[]>;

// Lowercase, strip accents and punctuation so "Império" matches "imperio".
function normalizeText(value: string) {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

// Hardcover only supplies what Google Books cannot: moods and series.
export function shouldEnrichWithHardcover(book: SearchBook) {
	return (
		book.source === "google-books" &&
		(book.moods.length === 0 || book.seriesName === null)
	);
}

function matchesIsbn(book: SearchBook, document: HardcoverBookDocument) {
	const isbns = new Set((document.isbns ?? []).map(normalizeIsbn));
	return (
		(book.isbn13 !== null && isbns.has(book.isbn13)) ||
		(book.isbn10 !== null && isbns.has(book.isbn10))
	);
}

function matchesTitleAndAuthor(
	book: SearchBook,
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
	book: SearchBook,
	documents: readonly HardcoverBookDocument[],
) {
	return (
		documents.find((document) => matchesIsbn(book, document)) ??
		documents.find((document) => matchesTitleAndAuthor(book, document)) ??
		null
	);
}

export function mergeHardcoverData(
	book: SearchBook,
	document: HardcoverBookDocument,
): SearchBook {
	const moods = normalizeSubjects(document.moods);
	const genres = normalizeSubjects(document.genres);

	return {
		...book,
		moods: book.moods.length > 0 ? book.moods : moods,
		genres: book.genres.length > 0 ? book.genres : genres,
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
