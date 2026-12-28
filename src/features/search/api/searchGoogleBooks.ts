import { createHash } from "node:crypto";

import { buildBookIdentityKey, normalizeIsbn } from "@/lib/book";
import { normalizeGenres } from "@/lib/genres";
import { buildBookArt } from "@/features/readingList/server/bookArt";
import { SEARCH_LIMIT } from "../constants";
import { SearchBook } from "../types/search.types";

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

// books.canonical_id is a Postgres `integer` (max 2^31 - 1), so keep 31 bits.
function buildGoogleBooksCanonicalId(sourceBookId: string) {
	const hash =
		createHash("sha256").update(sourceBookId).digest().readUInt32BE(0) &
		0x7fffffff;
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
	// Google reports 0 when it does not know the page count.
	const pages =
		typeof volumeInfo.pageCount === "number" && volumeInfo.pageCount > 0
			? volumeInfo.pageCount
			: null;
	const genres = normalizeGenres(volumeInfo.categories);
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
		seriesId: null,
		genres,
		moods: [],
		provider: "Google Books" as const,
	};
}

export async function searchGoogleBooks(
	query: string,
	options: { language?: string; startIndex?: number } = {},
): Promise<{
	results: SearchBook[];
}> {
	const params = new URLSearchParams({
		q: query,
		maxResults: String(SEARCH_LIMIT),
		printType: "books",
		orderBy: "relevance",
		startIndex: String(options.startIndex ?? 0),
	});

	if (options.language) {
		params.set("langRestrict", options.language);
	}

	if (process.env.GOOGLE_BOOKS_API_KEY) {
		params.set("key", process.env.GOOGLE_BOOKS_API_KEY);
	}

	// Plain fetch: apiFetch unwraps `json.data`, which Google's API does not use.
	const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params}`);
	const json = (await res.json()) as GoogleBooksSearchResponse & {
		error?: { message?: string };
	};

	if (!res.ok) {
		throw new Error(json.error?.message ?? `Google Books error ${res.status}`);
	}

	return { results: (json.items ?? []).map(mapGoogleBooksVolume) };
}
