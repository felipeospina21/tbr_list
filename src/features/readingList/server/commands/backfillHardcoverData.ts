import { eq, exists, isNull, not, or, sql } from "drizzle-orm";
import { DbClient, db } from "@/db/drizzle";
import { bookMoods, books } from "@/db/schema";
import {
	findHardcoverMatch,
	mergeHardcoverData,
} from "@/features/search/api/enrichBookWithHardcover";
import { searchHardcoverDocuments } from "@/features/search/api/searchHardcoverDocuments";
import { HardcoverBookDocument } from "@/features/search/types/hardcover.types";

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
	moods: string[];
};

export type BackfillPlan = {
	series: Partial<
		Pick<
			BackfillCandidate,
			"seriesName" | "seriesPosition" | "seriesCount" | "seriesId"
		>
	>;
	moods: string[];
};

/** Works out which missing fields a Hardcover match can fill. */
export function planHardcoverBackfill(
	book: BackfillCandidate,
	document: HardcoverBookDocument,
): BackfillPlan {
	const merged = mergeHardcoverData({ ...book, genres: [] }, document);
	const series: BackfillPlan["series"] = {};

	for (const key of [
		"seriesName",
		"seriesPosition",
		"seriesCount",
		"seriesId",
	] as const) {
		if (book[key] === null && merged[key] !== null) {
			Object.assign(series, { [key]: merged[key] });
		}
	}

	return {
		series,
		moods: book.moods.length === 0 ? merged.moods : [],
	};
}

/** Books with no Hardcover series ID or no moods. */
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
			hasMoods: sql<boolean>`${hasMoods}`,
		})
		.from(books)
		.where(or(isNull(books.hardcoverSeriesId), not(hasMoods)));

	return rows.map(({ hasMoods, ...row }) => ({
		...row,
		// Only emptiness matters for planning.
		moods: hasMoods ? ["existing"] : [],
	}));
}

export async function applyBackfillPlan(
	bookId: string,
	plan: BackfillPlan,
	client: DbClient = db,
) {
	await client.transaction(async (tx) => {
		const { seriesId, ...seriesFields } = plan.series;
		const set = {
			...seriesFields,
			...(seriesId !== undefined && { hardcoverSeriesId: seriesId }),
		};

		if (Object.keys(set).length > 0) {
			await tx
				.update(books)
				.set({ ...set, updatedAt: new Date() })
				.where(eq(books.id, bookId));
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
	const summary = { candidates: candidates.length, updated: 0, unmatched: 0, failed: 0 };

	log(`${candidates.length} books missing a series ID or moods.`);

	for (const [index, book] of candidates.entries()) {
		const label = `[${index + 1}/${candidates.length}] ${book.title} - ${book.author}`;

		try {
			const documents = await searchWithBackoff(`${book.title} ${book.author}`);
			const match = findHardcoverMatch(book, documents);

			if (!match) {
				summary.unmatched++;
				log(`${label}: no Hardcover match`);
			} else {
				const plan = planHardcoverBackfill(book, match);
				const changes = [
					...Object.entries(plan.series).map(([k, v]) => `${k}=${v}`),
					...(plan.moods.length ? [`moods=${plan.moods.join(",")}`] : []),
				];

				if (changes.length === 0) {
					log(`${label}: matched, nothing to fill`);
				} else {
					if (!dryRun) {
						await applyBackfillPlan(book.id, plan);
					}
					summary.updated++;
					log(`${label}: ${dryRun ? "would set" : "set"} ${changes.join(" ")}`);
				}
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
