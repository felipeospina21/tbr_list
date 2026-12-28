import { and, eq, exists, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db/drizzle";
import {
	bookGenres,
	bookMoods,
	books,
	readingChallenges,
	readingListItems,
	readingLists,
	readingProgressEvents,
	userReadingSessions,
} from "@/db/schema";
import type {
	ChallengePeriod,
	ChallengeProgress,
	ChallengeType,
} from "../types/challenge.types";
import {
	countRemainingSeriesBooks,
	getRangeBounds,
} from "../utils/challengeProgress";
import { getRemainingPages } from "../utils/pagesRead";

interface ChallengeRow {
	type: string;
	startDate: string;
	endDate: string;
	target: string | null;
	bookId: string | null;
}

async function countSeries(
	userId: string,
	{ target, bookId }: Pick<ChallengeRow, "target" | "bookId">,
	from: Date,
	to: Date,
) {
	// Whole series: the period is a deadline, so books finished earlier count.
	const rows = await db
		.selectDistinct({ bookId: userReadingSessions.bookId })
		.from(userReadingSessions)
		.innerJoin(books, eq(books.id, userReadingSessions.bookId))
		.where(
			and(
				eq(userReadingSessions.userId, userId),
				eq(userReadingSessions.status, "finished"),
				bookId ? gte(userReadingSessions.finishedAt, from) : undefined,
				lt(userReadingSessions.finishedAt, to),
				bookId
					? eq(userReadingSessions.bookId, bookId)
					: sql`lower(${books.seriesName}) = ${(target ?? "").toLowerCase()}`,
			),
		);

	return rows.length;
}

/** Size of a series and how many of its books are finished, from the user's lists. */
async function getSeriesTotals(userId: string, series: string) {
	const rows = await db
		.select({
			id: books.id,
			seriesCount: books.seriesCount,
			listType: readingLists.type,
		})
		.from(readingListItems)
		.innerJoin(readingLists, eq(readingListItems.listId, readingLists.id))
		.innerJoin(books, eq(readingListItems.bookId, books.id))
		.where(
			and(
				eq(readingLists.userId, userId),
				sql`lower(${books.seriesName}) = ${series.toLowerCase()}`,
			),
		);

	const known = new Set(rows.map((row) => row.id));
	const finished = new Set(
		rows.filter((row) => row.listType === "finished").map((row) => row.id),
	);
	const total = Math.max(0, ...rows.map((row) => row.seriesCount ?? 0));
	return {
		total: Math.max(total, known.size),
		known: known.size,
		finished: finished.size,
		declared: total,
	};
}

/** Books left to finish in a series. */
async function countUnfinishedSeriesBooks(userId: string, series: string) {
	const { declared, known, finished } = await getSeriesTotals(userId, series);
	return countRemainingSeriesBooks(declared, known, finished);
}

async function computeProgress(
	userId: string,
	challenge: ChallengeRow & { goal: number },
): Promise<{ progress: number; goal: number }> {
	const { type, startDate, endDate, target, goal } = challenge;
	const { from, to } = getRangeBounds(startDate, endDate);

	if (type === "series") {
		const progress = await countSeries(userId, challenge, from, to);
		if (challenge.bookId) return { progress, goal };
		// Whole series: the goal is the series size, so it reads "3 of 4".
		const { total } = await getSeriesTotals(userId, target ?? "");
		return { progress, goal: Math.max(total, progress, 1) };
	}

	const name = target?.toLowerCase() ?? "";
	const tagged =
		type === "genre"
			? exists(
					db
						.select({ one: sql`1` })
						.from(bookGenres)
						.where(
							and(
								eq(bookGenres.bookId, userReadingSessions.bookId),
								sql`lower(${bookGenres.genre}) = ${name}`,
							),
						),
				)
			: type === "mood"
				? exists(
						db
							.select({ one: sql`1` })
							.from(bookMoods)
							.where(
								and(
									eq(bookMoods.bookId, userReadingSessions.bookId),
									sql`lower(${bookMoods.mood}) = ${name}`,
								),
							),
					)
				: type === "author"
					? sql`lower(${books.author}) = ${name}`
					: undefined;

	const rows = await db
		.select({
			bookId: userReadingSessions.bookId,
			pages: books.pages,
			startedAt: userReadingSessions.startedReadingAt,
		})
		.from(userReadingSessions)
		.innerJoin(books, eq(books.id, userReadingSessions.bookId))
		.where(
			and(
				eq(userReadingSessions.userId, userId),
				eq(userReadingSessions.status, "finished"),
				gte(userReadingSessions.finishedAt, from),
				lt(userReadingSessions.finishedAt, to),
				tagged,
			),
		);

	// A book re-read inside the range still counts once.
	const byBook = new Map(rows.map((row) => [row.bookId, row]));
	if (type === "pages") {
		const progress = await countPagesRead(
			userId,
			[...byBook.values()],
			from,
			to,
		);
		return { progress, goal };
	}
	return { progress: byBook.size, goal };
}

/**
 * Pages read in `[from, to)`: progress logged in the range, plus what each
 * book finished in the range adds on top of its logged progress.
 */
async function countPagesRead(
	userId: string,
	finished: readonly {
		bookId: string;
		pages: number | null;
		startedAt: Date | null;
	}[],
	from: Date,
	to: Date,
) {
	const [inRange] = await db
		.select({
			pages: sql<number>`coalesce(sum(${readingProgressEvents.pages}), 0)::int`,
		})
		.from(readingProgressEvents)
		.where(
			and(
				eq(readingProgressEvents.userId, userId),
				gte(readingProgressEvents.createdAt, from),
				lt(readingProgressEvents.createdAt, to),
			),
		);

	const logged =
		finished.length === 0
			? []
			: await db
					.select({
						bookId: readingProgressEvents.bookId,
						pages: readingProgressEvents.pages,
						at: readingProgressEvents.createdAt,
					})
					.from(readingProgressEvents)
					.where(
						and(
							eq(readingProgressEvents.userId, userId),
							inArray(
								readingProgressEvents.bookId,
								finished.map(({ bookId }) => bookId),
							),
						),
					);

	const remaining = finished.reduce(
		(sum, book) =>
			sum +
			getRemainingPages(
				book.pages,
				logged.filter(({ bookId }) => bookId === book.bookId),
				book.startedAt,
			),
		0,
	);

	return Math.max(0, (inRange?.pages ?? 0) + remaining);
}

export async function getChallengesWithProgress(
	userId: string,
): Promise<ChallengeProgress[]> {
	const challenges = await db
		.select({
			challenge: readingChallenges,
			bookTitle: books.title,
		})
		.from(readingChallenges)
		.leftJoin(books, eq(books.id, readingChallenges.bookId))
		.where(eq(readingChallenges.userId, userId))
		.orderBy(
			sql`${readingChallenges.endDate} desc`,
			readingChallenges.createdAt,
		);

	return Promise.all(
		challenges.map(async ({ challenge, bookTitle }) => {
			const { progress, goal } = await computeProgress(userId, challenge);
			return {
				id: challenge.id,
				type: challenge.type as ChallengeType,
				period: challenge.period as ChallengePeriod,
				startDate: challenge.startDate,
				endDate: challenge.endDate,
				goal,
				target: challenge.target,
				bookId: challenge.bookId,
				bookTitle,
				progress,
			};
		}),
	);
}

export class InvalidSeriesChallengeError extends Error {}

export async function createChallenge(
	userId: string,
	input: {
		type: ChallengeType;
		period: ChallengePeriod;
		startDate: string;
		endDate: string;
		goal?: number;
		target: string | null;
		bookId?: string;
	},
) {
	const { goal, bookId, ...rest } = input;

	if (input.type !== "series") {
		await db
			.insert(readingChallenges)
			.values({ userId, ...rest, goal: goal ?? 1 });
		return;
	}

	const series = input.target ?? "";
	if (bookId) {
		const [book] = await db
			.select({ id: books.id })
			.from(readingListItems)
			.innerJoin(readingLists, eq(readingListItems.listId, readingLists.id))
			.innerJoin(books, eq(readingListItems.bookId, books.id))
			.where(
				and(
					eq(readingLists.userId, userId),
					eq(books.id, bookId),
					sql`lower(${books.seriesName}) = ${series.toLowerCase()}`,
				),
			)
			.limit(1);
		if (!book) throw new InvalidSeriesChallengeError("Book not in series.");
		await db
			.insert(readingChallenges)
			.values({ userId, ...rest, bookId, goal: 1 });
		return;
	}

	const remaining = await countUnfinishedSeriesBooks(userId, series);
	if (remaining < 1) {
		throw new InvalidSeriesChallengeError("Nothing left to finish.");
	}
	await db
		.insert(readingChallenges)
		.values({ userId, ...rest, goal: remaining });
}

export async function deleteChallenge(userId: string, id: string) {
	await db
		.delete(readingChallenges)
		.where(
			and(eq(readingChallenges.id, id), eq(readingChallenges.userId, userId)),
		);
}
