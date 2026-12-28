import z from "zod";
import { createBookSearchResponse } from "@/features/search/api/bookSearchResponse";
import { searchGoogleBooks } from "@/features/search/api/searchGoogleBooks";
import { SEARCH_LIMIT, SEARCH_MAX_RESULTS } from "@/features/search/constants";

// Where the page of results starts. Anything invalid falls back to the first page.
const startSchema = z.coerce
	.number()
	.int()
	.min(0)
	.max(SEARCH_MAX_RESULTS - SEARCH_LIMIT)
	.catch(0);

export async function GET(request: Request) {
	const url = new URL(request.url);
	const query = url.searchParams.get("q")?.trim() ?? "";
	const start = startSchema.parse(url.searchParams.get("start") ?? 0);
	return createBookSearchResponse(query, searchGoogleBooks, start);
}
