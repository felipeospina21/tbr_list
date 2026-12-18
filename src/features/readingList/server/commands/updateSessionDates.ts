import { db } from "@/db/drizzle";
import { AppError } from "@/lib/errors/AppError";
import { upsertUserReadingSession } from "./upsertUserReadingSession";
import { validateSessionDates } from "./validateSessionDates";

export interface UpdateSessionDatesInput {
	userId: string;
	bookId: string;
	startedReadingAt: Date | null;
	/** Finished or dropped date, depending on where the book is. */
	endedAt: Date | null;
}

/** Fixes the dates of a book's reading session, e.g. when it was moved late. */
export async function updateSessionDates(input: UpdateSessionDatesInput) {
	const session = await db.query.userReadingSessions.findFirst({
		where: (sessions, { and, eq }) =>
			and(eq(sessions.userId, input.userId), eq(sessions.bookId, input.bookId)),
	});

	if (!session) {
		throw new AppError("Reading session not found", 404, "NOT_FOUND");
	}

	const problem = validateSessionDates({
		status: session.status,
		startedReadingAt: input.startedReadingAt,
		endedAt: input.endedAt,
	});
	if (problem) throw new AppError(problem, 400, "BAD_REQUEST");

	await upsertUserReadingSession({
		userId: input.userId,
		bookId: input.bookId,
		status: session.status,
		startedReadingAt: input.startedReadingAt,
		...(session.status === "finished" && { finishedAt: input.endedAt }),
		...(session.status === "did_not_finish" && { dnfAt: input.endedAt }),
	});
}
