import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/drizzle";
import {
	bookGenres,
	bookMoods,
	books,
	readingListItems,
	readingLists,
	userReadingSessions,
} from "@/db/schema";
import type { LibraryRow } from "../types/suggestions.types";

/** Every book in the reader's lists, with its genres, moods and finish date. */
export async function getLibraryRows(userId: string): Promise<LibraryRow[]> {
	const rows = await db
		.select({
			id: books.id,
			title: books.title,
			author: books.author,
			seriesName: books.seriesName,
			list: readingLists.type,
			position: readingListItems.position,
			finishedAt: userReadingSessions.finishedAt,
		})
		.from(readingListItems)
		.innerJoin(readingLists, eq(readingListItems.listId, readingLists.id))
		.innerJoin(books, eq(readingListItems.bookId, books.id))
		.leftJoin(
			userReadingSessions,
			and(
				eq(userReadingSessions.bookId, books.id),
				eq(userReadingSessions.userId, userId),
			),
		)
		.where(eq(readingLists.userId, userId));

	if (rows.length === 0) return [];

	const ids = rows.map((row) => row.id);
	const [genres, moods] = await Promise.all([
		db
			.select()
			.from(bookGenres)
			.where(inArray(bookGenres.bookId, ids))
			.orderBy(bookGenres.rank),
		db.select().from(bookMoods).where(inArray(bookMoods.bookId, ids)),
	]);

	return rows.map((row) => ({
		...row,
		genres: genres.filter((g) => g.bookId === row.id).map((g) => g.genre),
		moods: moods.filter((m) => m.bookId === row.id).map((m) => m.mood),
	}));
}
