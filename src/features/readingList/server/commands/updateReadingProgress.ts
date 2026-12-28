import { and, eq } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { books, readingProgressEvents, userReadingSessions } from "@/db/schema";
import { getPagesGained } from "@/features/challenges/utils/pagesRead";
import { AppError } from "@/lib/errors/AppError";

export interface UpdateReadingProgressInput {
	userId: string;
	bookId: string;
	percent: number;
}

/**
 * Saves how far into the book the reader is. Only for books being read.
 * The pages gained are logged so page challenges count them on this day.
 */
export async function updateReadingProgress(input: UpdateReadingProgressInput) {
	await db.transaction(async (tx) => {
		const [current] = await tx
			.select({
				percent: userReadingSessions.progressPercent,
				pages: books.pages,
			})
			.from(userReadingSessions)
			.innerJoin(books, eq(books.id, userReadingSessions.bookId))
			.where(
				and(
					eq(userReadingSessions.userId, input.userId),
					eq(userReadingSessions.bookId, input.bookId),
					eq(userReadingSessions.status, "reading"),
				),
			);

		if (!current) {
			throw new AppError("This book is not being read", 404, "NOT_FOUND");
		}

		await tx
			.update(userReadingSessions)
			.set({ progressPercent: input.percent })
			.where(
				and(
					eq(userReadingSessions.userId, input.userId),
					eq(userReadingSessions.bookId, input.bookId),
					eq(userReadingSessions.status, "reading"),
				),
			);

		const gained = getPagesGained(
			current.percent,
			input.percent,
			current.pages,
		);
		if (gained) {
			await tx.insert(readingProgressEvents).values({
				userId: input.userId,
				bookId: input.bookId,
				pages: gained,
			});
		}
	});
}
