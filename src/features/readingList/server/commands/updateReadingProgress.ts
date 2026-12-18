import { and, eq } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { userReadingSessions } from "@/db/schema";
import { AppError } from "@/lib/errors/AppError";

export interface UpdateReadingProgressInput {
	userId: string;
	bookId: string;
	percent: number;
}

/** Saves how far into the book the reader is. Only for books being read. */
export async function updateReadingProgress(input: UpdateReadingProgressInput) {
	const updated = await db
		.update(userReadingSessions)
		.set({ progressPercent: input.percent })
		.where(
			and(
				eq(userReadingSessions.userId, input.userId),
				eq(userReadingSessions.bookId, input.bookId),
				eq(userReadingSessions.status, "reading"),
			),
		)
		.returning({ id: userReadingSessions.id });

	if (updated.length === 0) {
		throw new AppError("This book is not being read", 404, "NOT_FOUND");
	}
}
