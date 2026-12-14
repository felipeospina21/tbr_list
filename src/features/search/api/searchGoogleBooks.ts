import { createHash } from "node:crypto";

import { apiFetch } from "@/lib/api/apiFetch";
import { buildBookIdentityKey, normalizeIsbn, normalizeSubjects } from "@/lib/book";
import { buildBookArt } from "@/features/readingList/server/bookArt";
import { HARDCOVER_API_KEY, SEARCH_LIMIT } from "../constants";
import { SearchBook } from "../types/search.types";
import { searchHardcover } from "./searchHardcover";

type GoogleBooksIndustryIdentifier = {
	type?: string;
	identifier?: string;
};

type GoogleBooksVolumeInfo = {
	title?: string;
	subtitle?: string;
	authors?: string[];
	description?: string;
	pageCount?: number;
	categories?: string[];
	language?: string;
	publisher?: string;
	publishedDate?: string;
	averageRating?: number;
	ratingsCount?: number;
	imageLinks?: {
		thumbnail?: string;
		smallThumbnail?: string;
	};
	industryIdentifiers?: GoogleBooksIndustryIdentifier[];
};

type GoogleBooksVolume = {
	id?: string;
	volumeInfo?: GoogleBooksVolumeInfo;
};

type GoogleBooksSearchResponse = {
	items?: GoogleBooksVolume[];
};

type SearchFn = typeof searchHardcover;

function normalizeSearchText(value: string) {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function buildGoogleBooksCanonicalId(sourceBookId: string) {
	const hash = createHash("sha256").update(sourceBookId).digest().readUInt32BE(0);
	return hash === 0 ? 1 : hash;
}

function buildGoogleBooksCover(title: string, volumeInfo: GoogleBooksVolumeInfo) {
	const art = buildBookArt(title);
	const remoteCover =
		volumeInfo.imageLinks?.thumbnail?.trim() ??
		volumeInfo.imageLinks?.smallThumbnail?.trim() ??
		null;

	return remoteCover?.replace(/^http:\/\//i, "https://") ?? art.cover;
}

function extractIsbn(
	identifiers: GoogleBooksIndustryIdentifier[] | undefined,
	type: "ISBN_10" | "ISBN_13",
) {
	const identifier = identifiers?.find((item) => item.type === type)?.identifier;

	if (identifier) {
		return normalizeIsbn(identifier);
	}

	const normalizedIdentifier = identifiers
		?.map((item) => item.identifier?.trim())
		.filter(Boolean)
		.find((value) => (value ? normalizeIsbn(value).length === (type === "ISBN_10" ? 10 : 13) : false));

	return normalizedIdentifier ? normalizeIsbn(normalizedIdentifier) : null;
}

function parsePublishedYear(publishedDate: string | undefined) {
	if (!publishedDate) {
		return null;
	}

	const match = publishedDate.match(/\b(19|20)\d{2}\b/);
	return match ? Number(match[0]) : null;
}

function getStringOrNull(value: string | undefined) {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
}

export function mapGoogleBooksVolume(volume: GoogleBooksVolume): SearchBook {
	const volumeInfo = volume.volumeInfo ?? {};
	const title = getStringOrNull(volumeInfo.title) ?? "Untitled";
	const sourceBookId = volume.id?.trim() || title;
	const isbn13 = extractIsbn(volumeInfo.industryIdentifiers, "ISBN_13");
	const isbn10 = extractIsbn(volumeInfo.industryIdentifiers, "ISBN_10");
	const author = volumeInfo.authors?.[0]?.trim() || "Unknown author";
	const description =
		getStringOrNull(volumeInfo.description) ?? "No description available.";
	const pages = typeof volumeInfo.pageCount === "number" ? volumeInfo.pageCount : null;
	const genres = normalizeSubjects(volumeInfo.categories);
	const publishedDate = getStringOrNull(volumeInfo.publishedDate);
	const publishedYear = parsePublishedYear(publishedDate ?? undefined);
	const cover = buildGoogleBooksCover(title, volumeInfo);
	const art = buildBookArt(title);

	return {
		id: buildBookIdentityKey({
			source: "google-books",
			sourceBookId,
			isbn10,
			isbn13,
		}),
		source: "google-books" as const,
		sourceBookId,
		bookId: buildGoogleBooksCanonicalId(sourceBookId),
		isbn10,
		isbn13,
		title,
		subtitle: getStringOrNull(volumeInfo.subtitle),
		author,
		pages,
		language: getStringOrNull(volumeInfo.language),
		publishedYear,
		publishedDate,
		publisher: getStringOrNull(volumeInfo.publisher),
		averageRating:
			typeof volumeInfo.averageRating === "number" ? volumeInfo.averageRating : null,
		ratingsCount:
			typeof volumeInfo.ratingsCount === "number" ? volumeInfo.ratingsCount : null,
		description,
		cover,
		accent: art.accent,
		seriesName: null,
		seriesPosition: null,
		seriesCount: null,
		genres,
		moods: [],
		provider: "Google Books" as const,
	};
}

function isGeneratedCover(cover: string) {
	return cover.startsWith("data:image/svg+xml");
}

function shouldEnrichWithHardcover(book: SearchBook) {
	return (
		book.moods.length === 0 ||
		book.genres.length === 0 ||
		book.description === "No description available." ||
		isGeneratedCover(book.cover) ||
		book.publisher === null ||
		book.language === null ||
		book.publishedYear === null ||
		book.publishedDate === null ||
		book.pages === null ||
		book.averageRating === null ||
		book.ratingsCount === null ||
		book.seriesName === null
	);
}

function mergeBookData(primary: SearchBook, secondary: SearchBook): SearchBook {
	return {
		...primary,
		title: primary.title || secondary.title,
		subtitle: primary.subtitle ?? secondary.subtitle,
		author: primary.author || secondary.author,
		pages: primary.pages ?? secondary.pages,
		language: primary.language ?? secondary.language,
		publishedYear: primary.publishedYear ?? secondary.publishedYear,
		publishedDate: primary.publishedDate ?? secondary.publishedDate,
		publisher: primary.publisher ?? secondary.publisher,
		averageRating: primary.averageRating ?? secondary.averageRating,
		ratingsCount: primary.ratingsCount ?? secondary.ratingsCount,
		description:
			primary.description === "No description available."
				? secondary.description
				: primary.description,
		cover: isGeneratedCover(primary.cover) ? secondary.cover : primary.cover,
		accent: primary.accent,
		seriesName: primary.seriesName ?? secondary.seriesName,
		seriesPosition: primary.seriesPosition ?? secondary.seriesPosition,
		seriesCount: primary.seriesCount ?? secondary.seriesCount,
		isbn10: primary.isbn10 ?? secondary.isbn10,
		isbn13: primary.isbn13 ?? secondary.isbn13,
		genres: primary.genres.length > 0 ? primary.genres : secondary.genres,
		moods: primary.moods.length > 0 ? primary.moods : secondary.moods,
		provider: "Google Books" as const,
	};
}

async function findBestHardcoverMatch(
	queryBook: SearchBook,
	searchFn: SearchFn = searchHardcover,
) {
	if (searchFn === searchHardcover && !HARDCOVER_API_KEY?.trim()) {
		return null;
	}

	const response = await searchFn(`${queryBook.title} ${queryBook.author}`.trim());
	const results = response.results ?? [];

	if (results.length === 0) {
		return null;
	}

	const targetTitle = normalizeSearchText(queryBook.title);
	const targetAuthor = normalizeSearchText(queryBook.author);

	return (
		results.find(
			(book) =>
				normalizeSearchText(book.title) === targetTitle &&
				normalizeSearchText(book.author) === targetAuthor,
		) ??
		results.find((book) => normalizeSearchText(book.title) === targetTitle) ??
		results[0] ??
		null
	);
}

export async function enrichGoogleBookWithHardcover(
	book: SearchBook,
	searchFn: SearchFn = searchHardcover,
) {
	if (!shouldEnrichWithHardcover(book)) {
		return book;
	}

	try {
		const hardcoverBook = await findBestHardcoverMatch(book, searchFn);
		if (!hardcoverBook) {
			return book;
		}

		return mergeBookData(book, hardcoverBook);
	} catch {
		return book;
	}
}

export async function searchGoogleBooks(query: string): Promise<{
	results: SearchBook[];
}> {
	const response = await apiFetch<GoogleBooksSearchResponse>(
		`https://www.googleapis.com/books/v1/volumes?${new URLSearchParams({
			q: query,
			maxResults: String(SEARCH_LIMIT),
			printType: "books",
			orderBy: "relevance",
		})}`,
	);

	const mappedResults = (response.items ?? []).map(mapGoogleBooksVolume);
	const enrichedResults = await Promise.all(
		mappedResults.map((book) => enrichGoogleBookWithHardcover(book)),
	);

	return { results: enrichedResults };
}

export { shouldEnrichWithHardcover };
