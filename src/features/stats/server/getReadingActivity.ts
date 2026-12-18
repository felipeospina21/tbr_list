import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { userReadingSessions } from "@/db/schema";

export interface ReadingActivityEntry {
	bookId: string;
	startedReadingAt: string | null;
	finishedAt: string;
}

/** Finished books with the dates they were started and finished. */
export async function getReadingActivity(
	userId: string,
): Promise<ReadingActivityEntry[]> {
	const rows = await db
		.select({
			bookId: userReadingSessions.bookId,
			startedReadingAt: userReadingSessions.startedReadingAt,
			finishedAt: userReadingSessions.finishedAt,
		})
		.from(userReadingSessions)
		.where(
			and(
				eq(userReadingSessions.userId, userId),
				eq(userReadingSessions.status, "finished"),
				isNotNull(userReadingSessions.finishedAt),
			),
		);

	return rows.flatMap((row) =>
		row.finishedAt
			? [
					{
						bookId: row.bookId,
						startedReadingAt: row.startedReadingAt?.toISOString() ?? null,
						finishedAt: row.finishedAt.toISOString(),
					},
				]
			: [],
	);
}
