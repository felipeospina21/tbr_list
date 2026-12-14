import { createBookSearchResponse } from "@/features/search/api/bookSearchResponse";
import { searchGoogleBooks } from "@/features/search/api/searchGoogleBooks";

export async function GET(request: Request) {
	const url = new URL(request.url);
	const query = url.searchParams.get("q")?.trim() ?? "";
	return createBookSearchResponse(query, searchGoogleBooks);
}
