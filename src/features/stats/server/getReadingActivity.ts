import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { userReadingSessions } from "@/db/schema";

export interface ReadingActivityEntry {
	bookId: string;
	status: "reading" | "finished" | "did_not_finish";
	startedReadingAt: string | null;
	/** Null for books still being read, or finished before dates were recorded. */
	finishedAt: string | null;
	dnfAt: string | null;
	/** 0 to 100, set while reading. */
	progressPercent: number | null;
}

/** Books that are started, with the dates they were started and ended. */
export async function getReadingActivity(
	userId: string,
): Promise<ReadingActivityEntry[]> {
	const rows = await db
		.select({
			bookId: userReadingSessions.bookId,
			status: userReadingSessions.status,
			startedReadingAt: userReadingSessions.startedReadingAt,
			finishedAt: userReadingSessions.finishedAt,
			dnfAt: userReadingSessions.dnfAt,
			progressPercent: userReadingSessions.progressPercent,
		})
		.from(userReadingSessions)
		.where(
			and(
				eq(userReadingSessions.userId, userId),
				inArray(userReadingSessions.status, [
					"reading",
					"finished",
					"did_not_finish",
				]),
			),
		);

	return rows.flatMap((row) =>
		row.status === "to_be_read"
			? []
			: [
					{
						bookId: row.bookId,
						status: row.status,
						startedReadingAt: row.startedReadingAt?.toISOString() ?? null,
						finishedAt: row.finishedAt?.toISOString() ?? null,
						dnfAt: row.dnfAt?.toISOString() ?? null,
						progressPercent: row.progressPercent,
					},
				],
	);
}
