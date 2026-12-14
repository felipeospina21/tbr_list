import { asc, eq, exists, sql } from "drizzle-orm";
import { DbClient, db } from "@/db/drizzle";
import { bookGenres, bookMoods, books } from "@/db/schema";
import {
	findHardcoverMatch,
	mergeHardcoverData,
} from "@/features/search/api/enrichBookWithHardcover";
import { searchHardcoverDocuments } from "@/features/search/api/searchHardcoverDocuments";
import { HardcoverBookDocument } from "@/features/search/types/hardcover.types";
import { normalizeGenres } from "@/lib/genres";

export type BackfillCandidate = {
	id: string;
	title: string;
	author: string;
	isbn10: string | null;
	isbn13: string | null;
	seriesName: string | null;
	seriesPosition: number | null;
	seriesCount: number | null;
	seriesId: number | null;
	averageRating: number | null;
	ratingsCount: number | null;
	moods: string[];
	/** Current genres, main genre first. */
	genres: string[];
};

export type BackfillPlan = {
	series: Partial<
		Pick<
			BackfillCandidate,
			"seriesName" | "seriesPosition" | "seriesCount" | "seriesId"
		>
	>;
	rating: Partial<Pick<BackfillCandidate, "averageRating" | "ratingsCount">>;
	moods: string[];
	/** Full replacement list, main genre first; null when unchanged. */
	genres: string[] | null;
};

function sameList(a: readonly string[], b: readonly string[]) {
	return a.length === b.length && a.every((value, i) => value === b[i]);
}

/** Normalized, re-ranked genres when they differ from what is stored. */
export function planGenres(
	current: readonly string[],
	next: readonly string[],
) {
	const genres = normalizeGenres(next);
	return genres.length > 0 && !sameList(genres, current) ? genres : null;
}

/** Works out which missing fields a Hardcover match can fill. */
export function planHardcoverBackfill(
	book: BackfillCandidate,
	document: HardcoverBookDocument,
): BackfillPlan {
	const merged = mergeHardcoverData(book, document);
	const series: BackfillPlan["series"] = {};

	for (const key of ["seriesName", "seriesPosition", "seriesId"] as const) {
		if (book[key] === null && merged[key] !== null) {
			Object.assign(series, { [key]: merged[key] });
		}
	}

	// Series grow as new books come out, so the count is refreshed.
	const liveCount = document.featured_series?.series?.primary_books_count;
	if (typeof liveCount === "number" && liveCount !== book.seriesCount) {
		series.seriesCount = liveCount;
	}

	const rating: BackfillPlan["rating"] = {};
	for (const key of ["averageRating", "ratingsCount"] as const) {
		if (merged[key] !== book[key]) {
			Object.assign(rating, { [key]: merged[key] });
		}
	}

	return {
		series,
		rating,
		moods: book.moods.length === 0 ? merged.moods : [],
		genres: planGenres(book.genres, merged.genres),
	};
}

/**
 * Every book: genres, ratings and series counts can all change or need
 * re-ranking, and the plan skips anything already up to date.
 */
export async function findBackfillCandidates(
	client: DbClient = db,
): Promise<BackfillCandidate[]> {
	const hasMoods = exists(
		client
			.select({ one: sql`1` })
			.from(bookMoods)
			.where(eq(bookMoods.bookId, books.id)),
	);

	const rows = await client
		.select({
			id: books.id,
			title: books.title,
			author: books.author,
			isbn10: books.isbn10,
			isbn13: books.isbn13,
			seriesName: books.seriesName,
			seriesPosition: books.seriesPosition,
			seriesCount: books.seriesCount,
			seriesId: books.hardcoverSeriesId,
			averageRating: books.rating,
			ratingsCount: books.ratingsCount,
			hasMoods: sql<boolean>`${hasMoods}`,
		})
		.from(books);

	const genreRows = await client
		.select({ bookId: bookGenres.bookId, genre: bookGenres.genre })
		.from(bookGenres)
		.orderBy(asc(bookGenres.rank));

	return rows.map(({ hasMoods, ...row }) => ({
		...row,
		// Only emptiness matters for planning.
		moods: hasMoods ? ["existing"] : [],
		genres: genreRows.filter((g) => g.bookId === row.id).map((g) => g.genre),
	}));
}

export async function applyBackfillPlan(
	bookId: string,
	plan: BackfillPlan,
	client: DbClient = db,
) {
	await client.transaction(async (tx) => {
		const { seriesId, ...seriesFields } = plan.series;
		const { averageRating, ratingsCount } = plan.rating;
		const set = {
			...seriesFields,
			...(seriesId !== undefined && { hardcoverSeriesId: seriesId }),
			...(averageRating !== undefined && { rating: averageRating }),
			...(ratingsCount !== undefined && { ratingsCount }),
		};

		if (Object.keys(set).length > 0) {
			await tx
				.update(books)
				.set({ ...set, updatedAt: new Date() })
				.where(eq(books.id, bookId));
		}

		if (plan.genres) {
			await tx.delete(bookGenres).where(eq(bookGenres.bookId, bookId));
			await tx
				.insert(bookGenres)
				.values(plan.genres.map((genre, rank) => ({ bookId, genre, rank })));
		}

		if (plan.moods.length > 0) {
			await tx
				.insert(bookMoods)
				.values(plan.moods.map((mood) => ({ bookId, mood })))
				.onConflictDoNothing();
		}
	});
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Hardcover rate-limits bursts; space requests and back off on 429. */
async function searchWithBackoff(query: string, attempts = 4) {
	for (let attempt = 1; ; attempt++) {
		try {
			return await searchHardcoverDocuments(query);
		} catch (error) {
			if (attempt >= attempts || !String(error).includes("Too Many")) {
				throw error;
			}
			await sleep(5000 * attempt);
		}
	}
}

export async function backfillHardcoverData({
	dryRun,
	delayMs = 1500,
	log = console.log,
}: {
	dryRun: boolean;
	delayMs?: number;
	log?: (message: string) => void;
}) {
	const candidates = await findBackfillCandidates();
	const summary = {
		candidates: candidates.length,
		updated: 0,
		unmatched: 0,
		failed: 0,
	};

	log(`${candidates.length} books to check against Hardcover.`);

	for (const [index, book] of candidates.entries()) {
		const label = `[${index + 1}/${candidates.length}] ${book.title} - ${book.author}`;

		try {
			const documents = await searchWithBackoff(`${book.title} ${book.author}`);
			const match = findHardcoverMatch(book, documents);

			// Without a match, existing genres are still normalized and ranked.
			const plan: BackfillPlan = match
				? planHardcoverBackfill(book, match)
				: {
						series: {},
						rating: {},
						moods: [],
						genres: planGenres(book.genres, book.genres),
					};
			const changes = [
				...Object.entries(plan.series).map(([k, v]) => `${k}=${v}`),
				...Object.entries(plan.rating).map(
					([k, v]) => `${k}=${book[k as keyof typeof plan.rating]}->${v}`,
				),
				...(plan.moods.length ? [`moods=${plan.moods.join(",")}`] : []),
				...(plan.genres
					? [
							`genres=[${book.genres.slice(0, 2).join(",") || "-"}...]->[${plan.genres.slice(0, 2).join(",")}...]`,
						]
					: []),
			];

			if (!match) summary.unmatched++;

			if (changes.length === 0) {
				log(`${label}: ${match ? "nothing to change" : "no Hardcover match"}`);
			} else {
				if (!dryRun) {
					await applyBackfillPlan(book.id, plan);
				}
				summary.updated++;
				log(
					`${label}: ${match ? "" : "no match; "}${dryRun ? "would set" : "set"} ${changes.join(" ")}`,
				);
			}
		} catch (error) {
			summary.failed++;
			log(`${label}: failed (${String(error)})`);
		}

		if (index < candidates.length - 1) {
			await sleep(delayMs);
		}
	}

	return summary;
}
