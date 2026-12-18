import { and, eq, isNotNull, or } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { userReadingSessions } from "@/db/schema";

export interface ReadingActivityEntry {
	bookId: string;
	startedReadingAt: string | null;
	/** Null for books still being read. */
	finishedAt: string | null;
}

/** Finished and in-progress books with the dates they were started and finished. */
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
				or(
					eq(userReadingSessions.status, "reading"),
					and(
						eq(userReadingSessions.status, "finished"),
						isNotNull(userReadingSessions.finishedAt),
					),
				),
			),
		);

	return rows.map((row) => ({
		bookId: row.bookId,
		startedReadingAt: row.startedReadingAt?.toISOString() ?? null,
		finishedAt: row.finishedAt?.toISOString() ?? null,
	}));
}
