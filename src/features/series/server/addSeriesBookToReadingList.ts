import { addBookToReadingList } from "@/features/readingList/server/commands/addBookToReadingList";
import { searchGoogleBooks } from "@/features/search/api/searchGoogleBooks";
import { AppError } from "@/lib/errors/AppError";
import type { AddSeriesBookPayload } from "../schemas/addSeriesBook.schema";
import { pickSeriesBookMatch } from "./pickSeriesBookMatch";

export type AddSeriesBookInput = AddSeriesBookPayload & { userId: string };

export type AddSeriesBookDeps = {
	searchFn?: typeof searchGoogleBooks;
	addFn?: typeof addBookToReadingList;
};

/**
 * Adds a book of a series that is not in the reader's lists yet. Hardcover
 * lists the series but not full book data, so the book is looked up the same
 * way as a manual search and only added when the match is clear.
 */
export async function addSeriesBookToReadingList(
	input: AddSeriesBookInput,
	deps: AddSeriesBookDeps = {},
) {
	const searchFn = deps.searchFn ?? searchGoogleBooks;
	const addFn = deps.addFn ?? addBookToReadingList;

	const { results } = await searchFn(`${input.title} ${input.author}`.trim(), {
		language: input.language ?? undefined,
	});

	const match = pickSeriesBookMatch(results, input);
	if (!match) {
		throw new AppError(
			"Could not find that book. Try searching for it.",
			404,
			"NOT_FOUND",
		);
	}

	return addFn({
		userId: input.userId,
		type: input.type,
		// Keep the series link even when enrichment does not find it.
		book: {
			...match,
			seriesId: input.seriesId,
			seriesName: input.seriesName,
			seriesPosition: input.position,
		},
	});
}
