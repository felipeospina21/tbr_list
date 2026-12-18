import type { QueryClient } from "@tanstack/react-query";
import type { FetchSuggestions } from "@/app/api/suggestions/route";
import { SUGGESTIONS_QUERY_KEY } from "./useFetchSuggestions";

/** Takes a suggestion off the list right away, before the server answers. */
export function removeSuggestionFromCache(
	queryClient: QueryClient,
	suggestionId: string,
) {
	queryClient.setQueryData<FetchSuggestions>(SUGGESTIONS_QUERY_KEY, (list) =>
		list?.filter((suggestion) => suggestion.id !== suggestionId),
	);
}
