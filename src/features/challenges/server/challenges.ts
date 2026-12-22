import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db/drizzle";
import {
	bookGenres,
	readingChallenges,
	userReadingSessions,
} from "@/db/schema";
import type { ChallengeProgress } from "../types/challenge.types";

async function countFinished(
	userId: string,
	year: number,
	genre: string | null,
): Promise<number> {
	const inYear = and(
		eq(userReadingSessions.userId, userId),
		eq(userReadingSessions.status, "finished"),
		gte(userReadingSessions.finishedAt, new Date(Date.UTC(year, 0, 1))),
		lt(userReadingSessions.finishedAt, new Date(Date.UTC(year + 1, 0, 1))),
	);
	const count =
		sql<number>`count(distinct ${userReadingSessions.bookId})`.mapWith(Number);

	const query = db.select({ count }).from(userReadingSessions);
	const [row] = genre
		? await query
				.innerJoin(
					bookGenres,
					eq(bookGenres.bookId, userReadingSessions.bookId),
				)
				.where(and(inYear, sql`lower(${bookGenres.genre}) = ${genre}`))
		: await query.where(inYear);

	return row?.count ?? 0;
}

export async function getChallengesWithProgress(
	userId: string,
): Promise<ChallengeProgress[]> {
	const challenges = await db
		.select()
		.from(readingChallenges)
		.where(eq(readingChallenges.userId, userId))
		.orderBy(sql`${readingChallenges.year} desc`, readingChallenges.createdAt);

	return Promise.all(
		challenges.map(async ({ id, year, goal, genre }) => ({
			id,
			year,
			goal,
			genre,
			finished: await countFinished(userId, year, genre),
		})),
	);
}

export async function createChallenge(
	userId: string,
	input: { year: number; goal: number; genre: string | null },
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
