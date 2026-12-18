import { eq, sql } from "drizzle-orm";

import { type DbClient, db } from "@/db/drizzle";
import { books, readingListItems, readingLists } from "@/db/schema";
import { ReadingListType } from "@/features/readingList/types";
import { AppError } from "@/lib/errors/AppError";
import { ReadingListNotFoundError } from "@/lib/errors/ReadingListNotFoundError";
import { buildSessionUpdate } from "./buildSessionUpdate";
import { countBookReferences } from "./countBookReferences";
import { upsertUserReadingSession } from "./upsertUserReadingSession";
import { validateSessionDates } from "./validateSessionDates";

export interface TransferBookBetweenReadingListsInput {
	userId: string;
	bookId: string;
	sourceListType: ReadingListType;
	targetListType: ReadingListType;
	/** When the book was started, finished or dropped. Defaults to now. */
	date?: Date;
}

export interface TransferBookBetweenReadingListsResult {
	bookId: string;
	sourceListType: ReadingListType;
	targetListType: ReadingListType;
}

/** A chosen date must not be in the future or before the book's start date. */
async function assertValidMoveDate(
	tx: DbClient,
	input: TransferBookBetweenReadingListsInput,
	date: Date,
) {
	const target = input.targetListType;
	if (target === "to_be_read") return;

	const session = await tx.query.userReadingSessions.findFirst({
		where: (sessions, { and, eq }) =>
			and(eq(sessions.userId, input.userId), eq(sessions.bookId, input.bookId)),
	});

	const problem =
		target === "reading"
			? validateSessionDates({
					status: target,
					startedReadingAt: date,
					endedAt: null,
				})
			: validateSessionDates({
					status: target,
					startedReadingAt: session?.startedReadingAt ?? null,
					endedAt: date,
				});

	if (problem) throw new AppError(problem, 400, "BAD_REQUEST");
}

export async function transferBookBetweenReadingLists(
	input: TransferBookBetweenReadingListsInput,
): Promise<TransferBookBetweenReadingListsResult> {
	return db.transaction(async (tx) => {
		const [sourceList, targetList] = await Promise.all([
			tx.query.readingLists.findFirst({
				where: (lists, { and, eq }) =>
					and(
						eq(lists.userId, input.userId),
						eq(lists.type, input.sourceListType),
					),
			}),
			tx.query.readingLists.findFirst({
				where: (lists, { and, eq }) =>
					and(
						eq(lists.userId, input.userId),
						eq(lists.type, input.targetListType),
					),
			}),
		]);

		if (!sourceList || !targetList) {
			throw new ReadingListNotFoundError();
		}

		const sourceItem = await tx.query.readingListItems.findFirst({
			where: (items, { and, eq }) =>
				and(eq(items.listId, sourceList.id), eq(items.bookId, input.bookId)),
		});

		if (!sourceItem) {
			throw new Error("Book not found in the source reading list.");
		}

		const targetItem = await tx.query.readingListItems.findFirst({
			where: (items, { and, eq }) =>
				and(eq(items.listId, targetList.id), eq(items.bookId, input.bookId)),
		});

		await tx
			.delete(readingListItems)
			.where(eq(readingListItems.id, sourceItem.id));

		const [positionResult] = await tx
			.select({
				maxPosition: sql<number>`COALESCE(MAX(${readingListItems.position}), 0)`,
			})
			.from(readingListItems)
			.where(eq(readingListItems.listId, targetList.id));

		const nextPosition = (positionResult?.maxPosition ?? 0) + 1.0;

		if (targetItem) {
			await tx
				.update(readingListItems)
				.set({
					position: nextPosition,
					updatedAt: new Date(),
				})
				.where(eq(readingListItems.id, targetItem.id));
		} else {
			await tx.insert(readingListItems).values({
				id: crypto.randomUUID(),
				listId: targetList.id,
				bookId: input.bookId,
				position: nextPosition,
			});
		}

		if (input.date) {
			await assertValidMoveDate(tx, input, input.date);
		}

		const sessionUpdate = buildSessionUpdate(input.targetListType, input.date);

		await upsertUserReadingSession(
			{
				userId: input.userId,
				bookId: input.bookId,
				...sessionUpdate,
			},
			tx,
		);

		const references = await countBookReferences(input.bookId, tx);
		const remainingReferences =
			references.readingListItemRefs +
			references.readingSessionRefs +
			references.userBookMoodRefs;

		if (remainingReferences === 0) {
			await tx.delete(books).where(eq(books.id, input.bookId));
		}

		return {
			bookId: input.bookId,
			sourceListType: input.sourceListType,
			targetListType: input.targetListType,
		};
	});
}
