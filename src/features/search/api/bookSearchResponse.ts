import { ApiResponseHelper } from "@/lib/api/apiResponse";
import { SearchBook } from "../types/search.types";
import { searchGoogleBooks } from "./searchGoogleBooks";

type SearchFn = (query: string) => Promise<{ results: SearchBook[] }>;

export async function createBookSearchResponse(
	query: string,
	searchFn: SearchFn = searchGoogleBooks,
) {
	const trimmedQuery = query.trim();

	if (trimmedQuery.length < 2) {
		return ApiResponseHelper.success({ results: [] }, 200);
	}

	try {
		const outcome = await searchFn(trimmedQuery);
		return ApiResponseHelper.success(outcome, 200);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}
