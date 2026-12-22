import { and, eq, exists, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db/drizzle";
import {
	bookGenres,
	bookMoods,
	books,
	readingChallenges,
	userReadingSessions,
} from "@/db/schema";
import type {
	ChallengePeriod,
	ChallengeProgress,
	ChallengeType,
} from "../types/challenge.types";
import {
	countCompletedSeries,
	getRangeBounds,
} from "../utils/challengeProgress";

interface ChallengeRow {
	type: string;
	startDate: string;
	endDate: string;
	target: string | null;
}

async function countSeries(userId: string, from: Date, to: Date) {
	const rows = await db
		.select({
			bookId: userReadingSessions.bookId,
			seriesId: books.hardcoverSeriesId,
			seriesName: books.seriesName,
			seriesCount: books.seriesCount,
			status: userReadingSessions.status,
			finishedAt: userReadingSessions.finishedAt,
		})
		.from(userReadingSessions)
		.innerJoin(books, eq(books.id, userReadingSessions.bookId))
		.where(
			and(
				eq(userReadingSessions.userId, userId),
				sql`${books.seriesName} is not null`,
			),
		);

	return countCompletedSeries(
		rows.flatMap((row) =>
			row.seriesName ? [{ ...row, seriesName: row.seriesName }] : [],
		),
		from,
		to,
	);
}

async function computeProgress(
	userId: string,
	{ type, startDate, endDate, target }: ChallengeRow,
): Promise<number> {
	const { from, to } = getRangeBounds(startDate, endDate);

	if (type === "series") return countSeries(userId, from, to);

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
		.select({ bookId: userReadingSessions.bookId, pages: books.pages })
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
	const byBook = new Map(rows.map((row) => [row.bookId, row.pages ?? 0]));
	if (type === "pages") {
		return [...byBook.values()].reduce((sum, pages) => sum + pages, 0);
	}
	return byBook.size;
}

export async function getChallengesWithProgress(
	userId: string,
): Promise<ChallengeProgress[]> {
	const challenges = await db
		.select()
		.from(readingChallenges)
		.where(eq(readingChallenges.userId, userId))
		.orderBy(
			sql`${readingChallenges.endDate} desc`,
			readingChallenges.createdAt,
		);

	return Promise.all(
		challenges.map(async (challenge) => ({
			id: challenge.id,
			type: challenge.type as ChallengeType,
			period: challenge.period as ChallengePeriod,
			startDate: challenge.startDate,
			endDate: challenge.endDate,
			goal: challenge.goal,
			target: challenge.target,
			progress: await computeProgress(userId, challenge),
		})),
	);
}

export async function createChallenge(
	userId: string,
	input: {
		type: ChallengeType;
		period: ChallengePeriod;
		startDate: string;
		endDate: string;
		goal: number;
		target: string | null;
	},
) {
	await db.insert(readingChallenges).values({ userId, ...input });
}

export async function deleteChallenge(userId: string, id: string) {
	await db
		.delete(readingChallenges)
		.where(
			and(eq(readingChallenges.id, id), eq(readingChallenges.userId, userId)),
		);
}
