import { addBookToReadingList } from "@/features/readingList/server/commands/addBookToReadingList";
import { searchGoogleBooks } from "@/features/search/api/searchGoogleBooks";
import { pickSeriesBookMatch } from "@/features/series/server/pickSeriesBookMatch";
import { AppError } from "@/lib/errors/AppError";
import type { AddSuggestedBookPayload } from "../schemas/suggestions.schema";

export type AddSuggestedBookDeps = {
	searchFn?: typeof searchGoogleBooks;
	addFn?: typeof addBookToReadingList;
};

/**
 * Adds a suggested book to the TBR list. Hardcover results are not full book
 * records, so the book is looked up like a manual search and only added when
 * the title clearly matches.
 */
export async function addSuggestedBook(
	input: AddSuggestedBookPayload & { userId: string },
	deps: AddSuggestedBookDeps = {},
) {
	const searchFn = deps.searchFn ?? searchGoogleBooks;
	const addFn = deps.addFn ?? addBookToReadingList;

	const { results } = await searchFn(`${input.title} ${input.author}`.trim());

	const match = pickSeriesBookMatch(results, input);
	if (!match) {
		throw new AppError(
			"Could not find that book. Try searching for it.",
			404,
			"NOT_FOUND",
		);
	}

	return addFn({ userId: input.userId, type: "to_be_read", book: match });
}
