import { eq } from "drizzle-orm";
import { DbClient, db } from "@/db/drizzle";
import { books } from "@/db/schema";
import { searchGoogleBooks } from "@/features/search/api/searchGoogleBooks";
import { SearchBook } from "@/features/search/types/search.types";
import { DETECTABLE_LANGUAGES, isTextInLanguage } from "@/lib/language";

const NO_DESCRIPTION = "No description available.";

export type DescriptionCandidate = {
	id: string;
	title: string;
	author: string;
	isbn10: string | null;
	isbn13: string | null;
	description: string;
	language: string | null;
};

type SearchFn = (
	query: string,
	options?: { language?: string },
) => Promise<{ results: SearchBook[] }>;

function normalizeTitle(value: string) {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/\([^)]*\)/g, "") // "(El Archivo de las Tormentas 3)"
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

/** A description that is missing or not in the book's own language. */
export function needsLocalizedDescription(book: DescriptionCandidate) {
	if (!book.language || !DETECTABLE_LANGUAGES.includes(book.language)) {
		return false;
	}
	if (book.description === NO_DESCRIPTION) return true;

	return isTextInLanguage(book.description, book.language) === false;
}

function isUsable(result: SearchBook, language: string) {
	return (
		result.description !== NO_DESCRIPTION &&
		isTextInLanguage(result.description, language) === true
	);
}

/**
 * Hardcover gave the work's description (usually English). Look for one
 * in the book's language: the same ISBN first, then the same title and
 * author restricted to that language.
 */
export async function findLocalizedDescription(
	book: DescriptionCandidate,
	searchFn: SearchFn = searchGoogleBooks,
) {
	const language = book.language;
	if (!language) return null;

	for (const isbn of [book.isbn13, book.isbn10]) {
		if (!isbn) continue;

		const { results } = await searchFn(`isbn:${isbn}`);
		const match = results.find(
			(result) =>
				(result.isbn13 === isbn || result.isbn10 === isbn) &&
				isUsable(result, language),
		);
		if (match) return match.description;
	}

	const { results } = await searchFn(
		`intitle:"${book.title}" inauthor:"${book.author}"`,
		{ language },
	);
	const title = normalizeTitle(book.title);
	const match = results.find(
		(result) =>
			normalizeTitle(result.title) === title && isUsable(result, language),
	);

	return match?.description ?? null;
}

export async function findDescriptionCandidates(client: DbClient = db) {
	const rows = await client
		.select({
			id: books.id,
			title: books.title,
			author: books.author,
			isbn10: books.isbn10,
			isbn13: books.isbn13,
			description: books.description,
			language: books.language,
		})
		.from(books);

	return rows.filter(needsLocalizedDescription);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function backfillGoogleDescriptions({
	dryRun,
	delayMs = 300,
	log = console.log,
}: {
	dryRun: boolean;
	delayMs?: number;
	log?: (message: string) => void;
}) {
	const candidates = await findDescriptionCandidates();
	const summary = { updated: 0, unmatched: 0, failed: 0 };

	log(
		`${candidates.length} books with a missing or wrong-language description.`,
	);

	for (const [index, book] of candidates.entries()) {
		const label = `[${index + 1}/${candidates.length}] ${book.title} (${book.language})`;

		try {
			const description = await findLocalizedDescription(book);

			if (!description) {
				summary.unmatched++;
				log(`${label}: no ${book.language} description on Google`);
			} else {
				if (!dryRun) {
					await db
						.update(books)
						.set({ description, updatedAt: new Date() })
						.where(eq(books.id, book.id));
				}
				summary.updated++;
				log(
					`${label}: ${dryRun ? "would set" : "set"} "${description.slice(0, 70).replace(/\s+/g, " ")}..."`,
				);
			}
		} catch (error) {
			summary.failed++;
			log(`${label}: failed (${String(error)})`);
		}

		if (index < candidates.length - 1) await sleep(delayMs);
	}

	return summary;
}
